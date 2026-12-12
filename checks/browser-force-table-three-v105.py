#!/usr/bin/env python3
"""Operate both force tables through their canonical lesson URLs."""
import argparse
import math
from pathlib import Path
from runpy import run_path

from playwright.sync_api import expect, sync_playwright

Base=run_path(str(Path(__file__).with_name("browser-electrical-three-v102.py")))["Bench"]


def exercise(bench):
    sum_mode=bench.name=="vector_sum"
    record=bench.page.locator("[data-practice-action=record]")
    status=bench.page.locator("#practiceStatus")
    bench.click("force-read")
    expect(record).to_be_disabled()
    expect(status).to_contain_text("Gắn lực kế A")
    bench.click("force-first")
    bench.click("force-read")
    expect(status).to_contain_text("Gắn thêm" if sum_mode else "ray X")
    expect(record).to_be_disabled()
    if sum_mode:
        bench.click("force-second")
        bench.click("force-meter")
    else:
        bench.click("force-sensorX")
        bench.apparatus.locator("[data-force-part=sensorY]").press("Enter")
    gauge="force-second" if sum_mode else "force-first"
    start=bench.projected(gauge)
    before=bench.state()
    distance=bench.canvas.bounding_box()["width"]
    bench.drag(gauge,{"x":start["x"]-distance*.10,"y":start["y"]-distance*.07})
    assert bench.state()["angle"]!=before["angle"],bench.state()

    def save(index):
        bench.click("force-read")
        expect(record).to_be_enabled()
        record.press("Enter")
        expect(bench.page.locator("#practiceRows tr")).to_have_count(index)
        return bench.stored()["runs"][0]["readings"][-1]["values"]

    def put(key,value):
        field=bench.apparatus.locator(f"[data-force-setting={key}]")
        field.fill(str(value))
        field.press("Tab")

    row=save(1)
    a,b=row["forceA"],row.get("forceB",0)
    rad=math.radians(row["angle"])
    fx=a+b*math.cos(rad) if sum_mode else a*math.cos(rad)
    fy=(b if sum_mode else a)*math.sin(rad)
    assert abs(row["fx"]-fx)<=.00051 and abs(row["fy"]-fy)<=.00051,row
    put("forceA",3)
    if sum_mode:
        put("forceB",4)
    put("angle",90)
    expect(record).to_be_disabled()
    row=save(2)
    assert (row["fx"],row["fy"],row["result"])==((3,4,5) if sum_mode else (0,3,3)),row
    put("angle",0)
    row=save(3)
    assert (row["fx"],row["fy"],row["result"])==((7,0,7) if sum_mode else (3,0,3)),row
    bench.verify_notebook(3)


if __name__=="__main__":
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--url",default="http://127.0.0.1:4176")
    parser.add_argument("--chromium",required=True)
    parser.add_argument("--width",type=int)
    parser.add_argument("--screenshots",type=Path)
    args=parser.parse_args()
    with sync_playwright() as playwright:
        browser=playwright.chromium.launch(executable_path=args.chromium,args=["--use-angle=d3d11"])
        try:
            for width in ([args.width] if args.width else (1280,390,320)):
                for name in ("vector_sum","vector_components"):
                    bench=Base(browser,args.url,name,width)
                    try:
                        exercise(bench)
                        if args.screenshots:
                            bench.apparatus.locator(".practice-three-stage").screenshot(path=args.screenshots/f"{name}-{width}.png")
                        print(f"PASS {name} {width}px assembly, direct pull, axes, repeat and notebook",flush=True)
                    finally:
                        bench.context.close()
        finally:
            browser.close()
