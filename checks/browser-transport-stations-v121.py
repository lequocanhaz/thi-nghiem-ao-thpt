#!/usr/bin/env python3
"""Exercise the wire scanner, thermocouple and Brayton rigs on the primary routes."""
from math import pi, sqrt
from pathlib import Path
from runpy import run_path

suite=run_path(str(Path(__file__).with_name('browser-measurement-stations-v120.py')))
browser_suite=run_path(str(Path(__file__).with_name('browser-electric-measurement-v119.py')))['browser_suite']
cases={
    'skin_depth':('frequency',5000000,'depth',1e6/sqrt(pi*1e4*4*pi*1e-7*58e6)),
    'seebeck':('difference',-100,'emf',1.5),
    'brayton_cycle':('pressureRatio',10,'work',.35*8.314462618*(1300*(1-5**(-2/7))-300*(5**(2/7)-1))),
}
suite['cases'].update(cases)


def exercise(b,folder):
    # The station test verifies all three rows, exports and view switches itself.
    suite['run'](b,folder)
    rows=[item['values'] for item in b.stored()['runs'][0]['readings']]
    if b.name=='skin_depth':
        assert rows[0]['thin']==0 and rows[1]['thin']==1,rows
        assert abs(rows[0]['depth']/rows[1]['depth']-sqrt(500))<1e-6
    elif b.name=='seebeck':
        assert rows[1]['emf']==-3 and rows[1]['current']==-.6 and rows[1]['power']==1.8,rows
    else:
        for row in rows:
            assert abs(row['work']+row['compressor']-row['turbine'])<1e-5,row


if __name__=='__main__':
    browser_suite(cases,exercise,suite['Bench'],notebook_verified=True)
