#!/usr/bin/env python3
"""Operate all three rotational experiments through their canonical WebGL pages."""

import argparse
import json
import runpy
from pathlib import Path

from playwright.sync_api import expect, sync_playwright

Motion = runpy.run_path(str(Path(__file__).with_name("browser-motion-benches-three-v104.py")))["Motion"]
IDS=("rotational_inertia","angular_accel","rolling")
LEGACY={
    ID:{"state":state,"config":{"viewMode":"3d"},"rows":[{"values":list(state.values())}],"notes":"Số đo quay cũ","prediction":"So sánh hai lần"}
    for ID,state in zip(IDS,({"mass":1,"radius":.5,"omega":4},{"torque":2,"inertia":1,"t":1},{"mass":1,"radius":.3,"speed":3}))
}


def observe(bench,ID):
    with bench.page.expect_download() as backup:
        bench.key("[data-practice-action=legacy]")
    previous=json.loads(Path(backup.value.path()).read_text(encoding="utf-8"))
    assert previous["schema"]=="thpt.session.v1" and previous["id"]==ID
    assert all(previous[key]==value for key,value in LEGACY[ID].items())

    bench.tap("rotor-start")
    bench.check_gate("bộ phận quay")
    bench.drag("rotor-wheel","rotor-wheel-slot")
    assert bench.state()["wheel"],bench.state()
    bench.tap("rotor-start")
    bench.check_gate("ray bám" if ID=="rolling" else "bộ truyền")
    bench.tap("rotor-drive")
    bench.tap("rotor-start")
    bench.check_gate("đầu đọc quang")
    bench.drag("rotor-receiver","rotor-receiver-slot")
    assert bench.state()["receiver"],bench.state()
    bench.tap("rotor-start")
    bench.check_gate("Chỉnh mốc")
    bench.tap("rotor-zero")
    bench.tap("rotor-start")
    first=bench.measure(1)
    if ID=="rotational_inertia":
        assert (first["inertia"],first["pulseOmega"],first["energy"],first["momentum"])==(.125,.8,1,.5)
        bench.drag("rotor-setting","rotor-setting-max")
        assert bench.state()["radius"] >= 3.5,bench.state()
        bench.field("[data-rotor-setting=radius]",1)
        bench.tap("rotor-start")
        second=bench.measure(2)
        assert (second["inertia"],second["pulseOmega"],second["energy"])==(.5,.2,4)
    elif ID=="angular_accel":
        assert (first["omega"],first["alpha"],first["angle"],first["energy"])==(2,2,1,2)
        bench.drag("rotor-setting","rotor-setting-max")
        assert bench.state()["torque"] >= 35,bench.state()
        bench.field("[data-rotor-setting=torque]",2)
        bench.field("[data-rotor-setting=t]",2)
        bench.tap("rotor-start")
        second=bench.measure(2)
        assert (second["omega"],second["alpha"],second["angle"],second["energy"])==(4,2,4,8)
        bench.field("[data-rotor-setting=t]",0)
        bench.tap("rotor-start")
        bench.check_gate("khoảng đo lớn hơn")
    else:
        assert (first["omega"],first["timeS"],first["angle"],first["translation"],first["rotation"])==(10,.4,4,4.5,2.25)
        initial_x=bench.project("rotor-wheel")["world"][0]
        assert initial_x > .8
        center_y=bench.project("rotor-wheel")["world"][1]
        assert bench.project("rotor-index")["world"][1] > center_y+.2
        bench.drag("rotor-setting","rotor-setting-max")
        assert bench.state()["speed"] >= 35,bench.state()
        bench.field("[data-rotor-setting=speed]",3)
        bench.field("[data-rotor-setting=radius]",.6)
        bench.tap("rotor-start")
        second=bench.measure(2)
        assert (second["omega"],second["timeS"],second["angle"],second["translation"],second["rotation"])==(5,.4,2,4.5,2.25)
        bench.field("[data-rotor-setting=speed]",0)
        bench.tap("rotor-start")
        bench.check_gate("Tăng tốc độ tâm")

    bench.key('[data-practice-view="2d"]')
    expect(bench.canvas).to_have_count(0)
    if ID=="rotational_inertia":
        bench.field("[data-rotor-setting=omega]",0)
        bench.key("[data-rotor-action=start]")
        third=bench.measure(3)
        assert third["inertia"]==.5 and third["energy"]==0 and third["pulseOmega"]==.2
    elif ID=="angular_accel":
        bench.field("[data-rotor-setting=t]",10)
        bench.field("[data-rotor-setting=torque]",0)
        bench.key("[data-rotor-action=start]")
        third=bench.measure(3)
        assert third["alpha"]==third["omega"]==0 and third["timeS"]==10
    else:
        bench.field("[data-rotor-setting=speed]",50)
        bench.field("[data-rotor-setting=radius]",.01)
        bench.key("[data-rotor-action=start]")
        third=bench.measure(3)
        assert third["omega"]==5000 and third["timeS"]==.024 and third["translation"]==1250
    bench.key('[data-practice-view="3d"]')
    bench.ready()
    bench.roundtrip(3,["rotor-wheel","rotor-drive","rotor-receiver","rotor-setting"])
    assert bench.page.evaluate("(id)=>JSON.parse(localStorage.getItem('thpt-lab-v1'))[id]",ID)==LEGACY[ID]


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--url",default="http://127.0.0.1:4176")
    parser.add_argument("--chromium",required=True)
    parser.add_argument("--lab",choices=IDS)
    parser.add_argument("--width",type=int,choices=[1280,390,320])
    parser.add_argument("--screenshots",type=Path)
    args=parser.parse_args()
    with sync_playwright() as tool:
        browser=tool.chromium.launch(executable_path=args.chromium,headless=True,
                                     args=["--use-angle=d3d11","--enable-unsafe-swiftshader"])
        try:
            for width in [args.width] if args.width else [1280,390,320]:
                for ID in [args.lab] if args.lab else IDS:
                    bench=Motion(browser,args.url,ID,width,{"thpt-lab-v1":{ID:LEGACY[ID]}})
                    try:
                        observe(bench,ID)
                        if args.screenshots:
                            args.screenshots.mkdir(parents=True,exist_ok=True)
                            bench.canvas.screenshot(path=args.screenshots/f"{ID}-{width}.png")
                        print(f"PASS {ID} {width}px assembly, direct control, repeat, boundary, keyboard and exports",flush=True)
                    finally:
                        bench.context.close()
        finally:
            browser.close()


if __name__=="__main__":
    main()
