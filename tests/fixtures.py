"""Generate: python3 fixtures.py
Verify: python3 fixtures.py --horizontal joined.png --vertical stacked.png --csv merged.csv
Each option can be used alone. Any pixel mismatch fails unless --allow-rounding is set.
"""
from pathlib import Path
import argparse
import csv
import numpy as np
from PIL import Image

base=Path(__file__).parent
old=[
    ['ID','Order','Notes'],
    ['0011','Mugs','Call Renée, ask for "Jules".'],
    ['0012','Postcards','Collect Tuesday\nSide entrance'],
    ['0013','Prints','Before noon'],
    ['0013','Prints','After lunch'],
    ['','Spare','Needs an ID'],
    ['0014','Frames','Keep old quote'],
    ['0015','Albums','On hold'],
    ['0016','Signs','Ask for Alex'],
    ['0017','Rolls','Confirmed'],
    ['0018','Stands',''],
    ['11','Badges','Blue'],
]
new=[
    ['ID','Order','Notes'],
    ['0012','Postcards, matte',''],
    ['0016','Signs, small',''],
    ['0017','Rolls','Confirmed'],
    ['0011','Mugs – Café',''],
    ['0013','Prints',''],
    ['0019','New order',''],
    ['0014','Frames','New quote approved'],
    ['','Extra',''],
    ['0016','Signs, large',''],
    ['11','Badges',''],
    ['0018','Stands',''],
]
merged=[row[:] for row in new]
merged[1][2]='Collect Tuesday\nSide entrance'
merged[4][2]='Call Renée, ask for "Jules".'
merged[10][2]='Blue'

def write_csv(name,rows):
    with (base/name).open('w',encoding='utf-8-sig',newline='') as f:
        csv.writer(f).writerows(rows)

def pattern(w,colors,border):
    y,x=np.mgrid[:400,:w]
    a=np.full((400,w,4),255,dtype=np.uint8)
    shade=np.rint(6*np.sin((x+y)/14)+5*np.cos(x/19-y/45)+12*x/w+6*y/400).astype(int)
    a[:,:,:3]=np.array(colors)+shade[:,:,None]
    circle=(x-w*.55)**2+(y-205)**2
    a[circle<150**2,3]=170
    a[circle<116**2,3]=85
    a[circle<80**2,3]=0
    # At alpha 85 or 170 these channels are exactly representable when premultiplied.
    a[:,:,:3]-=a[:,:,:3]%3
    a[[0,-1],:,:3]=a[:,[0,-1],:3]=border
    return Image.fromarray(a)

def expected_image(horizontal):
    left=np.asarray(Image.open(base/'a.png').convert('RGBA'))
    right=np.asarray(Image.open(base/'b.png').convert('RGBA'))
    if horizontal:
        return np.concatenate((left,right),axis=1)
    lower=np.zeros_like(left)
    lower[:,:300,:]=right
    return np.concatenate((left,lower),axis=0)

def check_image(path,horizontal,relax):
    actual=np.asarray(Image.open(path).convert('RGBA')).astype(int)
    expected=expected_image(horizontal).astype(int)
    if actual.shape!=expected.shape:
        raise SystemExit(f'{path} expected {expected.shape[1]}x{expected.shape[0]}, got {actual.shape[1]}x{actual.shape[0]}')
    alpha=expected[:,:,3]
    rgb_diff=abs(expected[:,:,:3]-actual[:,:,:3]).max(axis=2)
    diff_alpha=alpha!=actual[:,:,3]
    changed=diff_alpha|((alpha>0)&(rgb_diff>0))
    rounding=changed&(~diff_alpha)&(alpha>0)&(alpha<255)&(rgb_diff<=1)
    fail=changed&(~rounding) if relax else changed
    print(f'{path} {actual.shape[1]}x{actual.shape[0]} - {changed.sum()} changed visible RGBA pixels ({rounding.sum()} potentially ±1 rounding), {diff_alpha.sum()} alpha changes')
    if fail.any():
        y,x=np.argwhere(fail)[0]
        raise SystemExit(f'FAIL at x={x} y={y}: expected {expected[y,x]}, found {actual[y,x]}')
    print('PASS')

def check_csv(path):
    with open(path,encoding='utf-8-sig',newline='') as f:
        rows=list(csv.reader(f))
    if rows!=merged:
        for i,(expected,actual) in enumerate(zip(merged,rows),1):
            if expected!=actual:
                raise SystemExit(f'FAIL record {i}: expected {expected!r}, found {actual!r}')
        raise SystemExit(f'FAIL expected {len(merged)} rows including header, found {len(rows)}')
    print('PASS - 11 data rows, all ordered fields match.')

if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__)
    for flag in ('horizontal','vertical','csv'):
        p.add_argument('--'+flag)
    p.add_argument('--allow-rounding',action='store_true')
    args=p.parse_args()
    if not (args.horizontal or args.vertical or args.csv):
        pattern(600,[66,142,134],[242,73,82]).save(base/'a.png')
        pattern(300,[198,134,76],[44,57,180]).save(base/'b.png')
        write_csv('before.csv',old)
        write_csv('after.csv',new)
        write_csv('expected.csv',merged)
    if args.horizontal: check_image(args.horizontal,True,args.allow_rounding)
    if args.vertical: check_image(args.vertical,False,args.allow_rounding)
    if args.csv: check_csv(args.csv)
