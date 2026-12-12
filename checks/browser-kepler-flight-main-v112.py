#!/usr/bin/env python3
"""Operate orbital and radial launches on the three canonical lesson pages."""
import argparse
import json
import math
import runpy
from pathlib import Path

from playwright.sync_api import expect, sync_playwright

Motion = runpy.run_path(str(Path(__file__).with_name("browser-motion-benches-three-v104.py")))["Motion"]
PARTS = {
    "orbit": ("host", "launcher", "gate"),
    "kepler": ("host", "orbiter", "gate"),
    "escape_speed": ("host", "launcher", "energy"),
}
LEGACY = {
    key: {"state": state, "config": {"viewMode": "3d"}, "rows": [{"values": list(state.values())}],
          "notes": "Giữ phép đo cũ", "prediction": "Dự đoán"}
    for key, state in zip(PARTS, ({"radius": 7000, "planet": 5.972}, {"axis": 1},
                                  {"radius": 6371, "planet": 5.972}))
}
MU = 6.6743e-11 * 5.972e24


class FlightBench(Motion):
    def ready(self):
        expect(self.canvas).to_be_visible(timeout=45000)
        expect(self.shell.locator("[data-practice-fit]")).to_be_visible()


def near(actual, expected, tolerance=5.1e-9):
    assert abs(actual - expected) <= tolerance, (actual, expected)


def prepare(b):
    with b.page.expect_download() as storage:
        b.key("[data-practice-action=legacy]")
    exported = json.loads(Path(storage.value.path()).read_text(encoding="utf-8"))
    assert exported["schema"] == "thpt.session.v1" and exported["id"] == b.lab
    assert all(exported[key] == value for key, value in LEGACY[b.lab].items())
    b.tap("flight-start")
    b.check_gate("Gắn thiên thể")
    for index, part in enumerate(PARTS[b.lab]):
        fixture = "flight-" + part
        if index==2:
            b.drag(fixture, fixture+"-slot")
        else:
            b.tap(fixture)
        assert b.state()["fitted"][part], (part,b.state())
    b.tap("flight-start")
    b.check_gate("Đặt mốc")
    b.tap("flight-zero")
    assert b.state()["zero"]


def put(b, key, value):
    b.field("[data-kepler-field="+key+"]", value)


def orbit(b):
    put(b,"velocity",0)
    b.tap("flight-start")
    b.check_gate("lệch khỏi quỹ đạo tròn")
    b.tap("flight-tune")
    b.tap("flight-start")
    first=b.measure(1)
    radius=7e6
    near(first["period"],2*math.pi*radius*math.sqrt(radius/MU)/60)
    b.drag("flight-adjust","flight-adjust-max")
    assert b.state()["params"]["radius"]>=28000
    put(b,"radius",14000)
    b.tap("flight-tune")
    b.tap("flight-start")
    second=b.measure(2)
    near(second["period"],first["period"]*math.sqrt(8),2e-8)
    assert second["speed"]<first["speed"]
    b.key('[data-practice-view="2d"]')
    put(b,"radius",30000)
    put(b,"planet",10)
    b.key("[data-kepler-action=tune]")
    b.key("[data-kepler-action=start]")
    third=b.measure(3)
    near(third["acc"],6.6743e-11*10e24/(3e7)**2)
    return "min"


def kepler(b):
    b.tap("flight-start")
    first=b.measure(1)
    assert first["period"]==first["ratio"]==1
    b.drag("flight-adjust","flight-adjust-max")
    assert b.state()["params"]["axis"]>=4.6
    put(b,"axis",2)
    put(b,"eccentricity",.62)
    b.tap("flight-start")
    second=b.measure(2)
    near(second["period"],2*math.sqrt(2))
    assert second["square"]==second["cube"]==8 and second["eccentricity"]==.62
    b.key('[data-practice-view="2d"]')
    put(b,"axis",.3)
    put(b,"eccentricity",.75)
    b.key("[data-kepler-action=start]")
    third=b.measure(3)
    near(third["square"],.027)
    assert third["ratio"]==1
    return "yr"


def escape(b):
    potential=MU/6371000/1e6
    put(b,"velocity",6)
    b.tap("flight-start")
    first=b.measure(1)
    near(first["energy"],18-potential)
    assert first["regime"]==-1
    b.drag("flight-adjust","flight-adjust-max")
    assert b.state()["params"]["velocity"]>=36
    b.tap("flight-tune")
    b.tap("flight-start")
    second=b.measure(2)
    near(second["escape"],math.sqrt(2*potential))
    assert second["trial"]==second["escape"] and second["energy"]==second["regime"]==0
    b.key('[data-practice-view="2d"]')
    put(b,"velocity",16)
    b.key("[data-kepler-action=start]")
    third=b.measure(3)
    near(third["excess"],math.sqrt(2*(128-potential)))
    assert third["regime"]==1 and third["energy"]>0
    return "km²/s²"


def exercise(b):
    prepare(b)
    unit={"orbit":orbit,"kepler":kepler,"escape_speed":escape}[b.lab](b)
    b.key('[data-practice-view="3d"]')
    b.ready()
    if b.touch:
        value=b.shell.locator(".practice-screen-label:visible .practice-screen-value").filter(has_text=unit)
        expect(value.first).to_be_visible()
        assert value.first.evaluate("e=>e.scrollWidth<=e.clientWidth+1")
    b.roundtrip(3,["flight-"+key for key in PARTS[b.lab]])
    assert b.page.evaluate("(id)=>JSON.parse(localStorage.getItem('thpt-lab-v1'))[id]",b.lab)==LEGACY[b.lab]


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--url",default="http://127.0.0.1:4176")
    parser.add_argument("--chromium",required=True)
    parser.add_argument("--lab",choices=PARTS)
    parser.add_argument("--width",type=int,choices=(1280,390,320))
    parser.add_argument("--screenshots",type=Path)
    args=parser.parse_args()
    with sync_playwright() as p:
        browser=p.chromium.launch(executable_path=args.chromium,args=["--use-angle=d3d11"])
        try:
            for width in (args.width,) if args.width else (1280,390,320):
                for lab in (args.lab,) if args.lab else PARTS:
                    bench=FlightBench(browser,args.url,lab,width,{"thpt-lab-v1":{lab:LEGACY[lab]}})
                    try:
                        exercise(bench)
                        if args.screenshots:
                            args.screenshots.mkdir(parents=True,exist_ok=True)
                            bench.canvas.screenshot(path=args.screenshots/f"{lab}-{width}.png")
                        print(f"PASS {lab} {width}px setup, 3D drag, repeated trajectory, reload and exports",flush=True)
                    finally:
                        bench.context.close()
        finally:
            browser.close()


if __name__=="__main__":
    main()
