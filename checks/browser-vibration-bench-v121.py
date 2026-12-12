#!/usr/bin/env python3
"""Directly exercise the physical components and notebook of seven vibration labs."""
import math
import runpy
from pathlib import Path

main=runpy.run_path(str(Path(__file__).with_name('browser-mechanics-rig-v120.py')))['main']
pi=math.pi


def endpoint(acceleration,initial=.05):
    # Independent midpoint integration over one second.
    steps=30000
    h=1/steps
    x,v=initial,0
    for i in range(steps):
        half_v=v+h/2*acceleration(i*h,x,v)
        x,v=x+h*half_v,v+h*acceleration((i+.5)*h,x+h/2*v,half_v)
    return x


def amplitude(f):
    w=f*2*pi
    coupling=12+.1j*w
    return abs(1/(40+.5j*w-w*w+coupling-coupling**2/(coupling-.3*w*w)))


def transfer(r):
    return abs((1+.4j*r)/(1-r*r+.4j*r))


cases={
    'coupled_pendulums':('Lắp xe trái','Kéo xe trái','Xe trái','coupling','x1',
                         .05*(math.cos(math.sqrt(20))+math.cos(6)),{'t':0},.1),
    'u_tube_oscillation':('Gắn vòi rót','Rót và ép nước','Chu kì','liquidLength','period',
                          2*pi/math.sqrt(19.62),{'liquidLength':.2},2*pi*math.sqrt(.2/19.62)),
    'vibration_absorber':('Lắp khối chính','Mắc lò xo phụ','Biên độ','frequency','amplitude1',
                          amplitude(1),{'frequency':.1},amplitude(.1)),
    'base_isolation':('Lắp đế rung','Căn hai mốc','Độ truyền','ratio','transmissibility',
                      transfer(2),{'ratio':.1},transfer(.1)),
    'parametric_oscillation':('Lắp lò xo','Nạp điều biến','Li độ','modulation','x',
                              endpoint(lambda t,x,v:-.12*pi*v-4*pi*pi*(1+.2*math.cos(4*pi*t))*x),{'t':0},.05),
    'duffing':('Lắp lò xo phi tuyến','Căn lực kế','Li độ','cubic','x',
               endpoint(lambda t,x,v:.5*math.cos(1.6*pi*t)-.4*v-16*x-15*x**3),{'t':0},.05),
    'van_der_pol':('Gắn bộ hồi tiếp','Đóng hồi tiếp','Li độ','gain','x',
                   endpoint(lambda t,x,v:.5*(1-x*x)*v-4*x,.3),{'t':0},.3),
}

if __name__=='__main__':
    main(cases,__doc__)
