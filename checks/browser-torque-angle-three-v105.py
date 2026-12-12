#!/usr/bin/env python3
"""Measure the moment of a force through the original lesson page."""
import argparse
import math
from pathlib import Path
from runpy import run_path

from playwright.sync_api import expect, sync_playwright

Base=run_path(str(Path(__file__).with_name("browser-electrical-three-v102.py")))["Bench"]


def exercise(bench):
    record=bench.page.locator("[data-practice-action=record]")
    status=bench.page.locator("#practiceStatus")
    bench.click("torque-read")
    expect(status).to_contain_text("Lắp thanh")
    expect(record).to_be_disabled()
    bench.click("torque-arm")
    bench.click("torque-gauge")
    bench.click("torque-read")
    expect(status).to_contain_text("Gắn đầu đo mômen")
    expect(record).to_be_disabled()
    bench.click("torque-sensor")
    width=bench.canvas.bounding_box()["width"]
    start=bench.projected("torque-ring")
    bench.drag("torque-ring",{"x":start["x"]+width*.09,"y":start["y"]})
    assert bench.state()["distance"]>100,bench.state()
    start=bench.projected("torque-gauge")
    bench.drag("torque-gauge",{"x":start["x"]-width*.075,"y":start["y"]-width*.09})
    assert bench.state()["angle"]>30,bench.state()

    def save(index):
        bench.click("torque-read")
        expect(record).to_be_enabled()
        record.press("Enter")
        expect(bench.page.locator("#practiceRows tr")).to_have_count(index)
        return bench.stored()["runs"][0]["readings"][-1]["values"]

    def put(key,value):
        field=bench.apparatus.locator(f"[data-torque-setting={key}]")
        field.fill(str(value))
        field.press("Tab")

    row=save(1)
    lever=row["lengthM"]*math.sin(math.radians(row["angle"]))
    assert abs(row["armM"]-lever)<=.00051 and abs(row["torqueNm"]-lever*row["forceN"])<=.00051,row
    put("force",30)
    put("distance",3)
    put("angle",90)
    expect(record).to_be_disabled()
    row=save(2)
    assert (row["armM"],row["torqueNm"],row["perpendicularN"])==(3,90,30),row
    put("angle",0)
    row=save(3)
    assert (row["armM"],row["torqueNm"],row["perpendicularN"])==(0,0,0),row
    bench.verify_notebook(3)


if __name__=="__main__":
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--url",default="http://127.0.0.1:4176")
    parser.add_argument("--chromium",required=True)
    parser.add_argument("--width",type=int)
    args=parser.parse_args()
    with sync_playwright() as playwright:
        browser=playwright.chromium.launch(executable_path=args.chromium,args=["--use-angle=d3d11"])
        try:
            for width in ([args.width] if args.width else (1280,390,320)):
                bench=Base(browser,args.url,"torque_angle",width)
                try:
                    exercise(bench)
                    print(f"PASS torque angle {width}px slide and pull, prerequisites, boundary and notebook",flush=True)
                finally:
                    bench.context.close()
        finally:
            browser.close()
