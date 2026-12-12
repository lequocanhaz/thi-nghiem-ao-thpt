#!/usr/bin/env python3
"""Exercise the three canonical 3D rotation demonstrations."""

import argparse
import json
import math
import runpy
from pathlib import Path

from playwright.sync_api import expect, sync_playwright

Motion=runpy.run_path(str(Path(__file__).with_name("browser-motion-benches-three-v104.py")))["Motion"]
IDS=("rolling_race","yoyo_drop","angular_momentum")
LEGACIES={
    key:{"state":state,"config":{"viewMode":"3d"},"rows":[{"values":list(state.values())}],
         "notes":"Số đo cũ","prediction":"So sánh kết quả"}
    for key,state in zip(IDS,({"angle":20,"distance":2},{"mass":1,"height":.8,"ratio":.5},
                             {"omega0":1,"radius":.6,"inertia":1,"handMass":2}))
}


def setup(bench,ID):
    with bench.page.expect_download() as backup:
        bench.key("[data-practice-action=legacy]")
    previous=json.loads(Path(backup.value.path()).read_text(encoding="utf-8"))
    assert previous["schema"]=="thpt.session.v1" and previous["id"]==ID
    assert all(previous[key]==value for key,value in LEGACIES[ID].items())
    fixtures={
        "rolling_race":("sphere","disk","ring","grip","gate"),
        "yoyo_drop":("hanger","spool","sensor","gate"),
        "angular_momentum":("left","right","encoder"),
    }
    needed={"rolling_race":"Đặt cầu đặc","yoyo_drop":"Móc đầu dây","angular_momentum":"Gài quả cân bên trái"}
    bench.tap("demo-start")
    bench.check_gate(needed[ID])
    for i,key in enumerate(fixtures[ID]):
        instrument=f"demo-{key}"
        if i==0 or (i==len(fixtures[ID])-1 and ID!="rolling_race"):
            bench.drag(instrument,instrument+"-slot")
        else:
            bench.tap(instrument)
        assert bench.state()["fitted"][key],(key,bench.state())
    bench.tap("demo-start")
    bench.check_gate("Chỉnh mốc")
    bench.tap("demo-tare")


def check(bench,ID):
    setup(bench,ID)
    if ID=="rolling_race":
        bench.field("[data-demo-setting=angle]",30)
        bench.tap("demo-start")
        first=bench.measure(1)
        for key,shape in (("sphereTime",1.4),("diskTime",1.5),("ringTime",2)):
            assert abs(first[key]-math.sqrt(4*shape/4.905))<6e-9,first
        bench.drag("demo-setting","demo-setting-max")
        assert bench.state()["params"]["angle"]>=43
        bench.field("[data-demo-setting=angle]",30)
        bench.field("[data-demo-setting=distance]",.5)
        bench.tap("demo-start")
        second=bench.measure(2)
        assert abs(first["sphereTime"]-2*second["sphereTime"])<=2e-8
        bench.key('[data-practice-view="2d"]')
        bench.field("[data-demo-setting=angle]",55)
        bench.field("[data-demo-setting=distance]",.02)
        bench.key("[data-demo-action=start]")
        third=bench.measure(3)
        assert third["sphereTime"]<third["diskTime"]<third["ringTime"]<.11
        ids=["demo-sphere","demo-disk","demo-ring","demo-setting"]
    elif ID=="yoyo_drop":
        bench.tap("demo-start")
        first=bench.measure(1)
        assert first["acc"]==3.27 and first["tension"]==6.54 and abs(first["dropTime"]-math.sqrt(1.6/3.27))<6e-9
        bench.drag("demo-setting","demo-setting-max")
        assert bench.state()["params"]["ratio"]>=.8
        bench.field("[data-demo-setting=ratio]",1)
        bench.tap("demo-start")
        second=bench.measure(2)
        assert second["acc"]==6.54 and second["tension"]==3.27 and second["dropTime"]<first["dropTime"]
        bench.key('[data-practice-view="2d"]')
        bench.field("[data-demo-setting=height]",.01)
        bench.field("[data-demo-setting=ratio]",.15)
        bench.key("[data-demo-action=start]")
        third=bench.measure(3)
        assert third["tension"]>9.38 and .21<third["dropTime"]<.23
        ids=["demo-hanger","demo-spool","demo-sensor","demo-gate"]
    else:
        bench.field("[data-demo-setting=radius]",.5)
        bench.tap("demo-start")
        first=bench.measure(1)
        assert first["omega"]==2.5 and first["momentum"]==first["endMomentum"]==5 and first["work"]==3.75
        bench.drag("demo-setting","demo-setting-max")
        assert bench.state()["params"]["radius"]>=4.5
        bench.field("[data-demo-setting=radius]",1.2)
        bench.tap("demo-start")
        second=bench.measure(2)
        assert second["omega"]<1 and second["momentum"]==second["endMomentum"]==5 and second["work"]<0
        bench.key('[data-practice-view="2d"]')
        bench.field("[data-demo-setting=radius]",1)
        bench.key("[data-demo-action=start]")
        third=bench.measure(3)
        assert third["omega"]==1 and third["momentum"]==5 and third["work"]==0
        ids=["demo-left","demo-right","demo-encoder"]
    bench.key('[data-practice-view="3d"]')
    bench.ready()
    bench.roundtrip(3,ids)
    assert bench.page.evaluate("(id)=>JSON.parse(localStorage.getItem('thpt-lab-v1'))[id]",ID)==LEGACIES[ID]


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
                    bench=Motion(browser,args.url,ID,width,{"thpt-lab-v1":{ID:LEGACIES[ID]}})
                    try:
                        check(bench,ID)
                        if args.screenshots:
                            args.screenshots.mkdir(parents=True,exist_ok=True)
                            bench.canvas.screenshot(path=args.screenshots/f"{ID}-{width}.png")
                        print(f"PASS {ID} {width}px direct assembly, movement, repeat, boundary and saved exports",flush=True)
                    finally:
                        bench.context.close()
        finally:
            browser.close()


if __name__=="__main__":
    main()
