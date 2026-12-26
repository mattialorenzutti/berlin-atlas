"""Rebuild the two linear maps for the plaza portico (Python, NumPy, Pillow)."""
from pathlib import Path
import numpy as np
from PIL import Image

OUT = Path(__file__).resolve().parents[1] / 'public/materials/portico'
OUT.mkdir(parents=True, exist_ok=True)


def save(name, channels):
    rgb = np.stack(channels, axis=-1)
    Image.fromarray(np.clip(np.rint(rgb * 255), 0, 255).astype('uint8')).save(OUT / name)


def travertine(n=768):
    # Periodic calcite beds, interrupted veins, and cavities concentrated
    # along the softer beds. R/G store tangent slopes, B stores mineral tone.
    rng = np.random.default_rng(164)
    v, u = np.mgrid[:n, :n] / n

    def noise(w, h, t=v):
        field = rng.normal(size=(h, w))
        x, y = u*w, t*h
        i, j = np.floor(x).astype(int), np.floor(y).astype(int)
        a, b = x-i, y-j
        a, b = a*a*(3-2*a), b*b*(3-2*b)
        def row(k):
            return field[k % h, i % w]*(1-a) + field[k % h, (i+1) % w]*a
        return row(j)*(1-b) + row(j+1)*b

    bed = v + .012*noise(4, 5) + .002*noise(12, 19) + .0009*noise(35, 42)
    bands = .55*noise(6, 24, bed) + .38*noise(14, 82, bed) + .2*noise(55, 220, bed)
    vein = np.maximum(0, -bands - .45)
    grain = noise(n, n)
    pores = np.maximum(0, noise(222, 421) + .4*grain + 1.4*vein - 1.62)
    height = .08*grain + .12*bands - .6*pores - .13*vein
    tone = .55 + .07*bands + .03*noise(8, 7) + .025*grain - .32*pores - .06*vein
    def slope(axis):
        return .5 + .23*(np.roll(height, 1, axis)-np.roll(height, -1, axis))
    save('travertine.png', [slope(1), slope(0), tone])


# A repeating 9 m bay. Local z=0 crosses the column axes. Trace against
# the back wall, soffit, neighbouring columns, landing, stair slope and plaza.
def trace(x, y, z, dx, dy, dz):
    far = 1e4
    def plane(t, inside=True):
        return np.where((t > .002) & inside, t, far)
    wall = plane((-5-z)/dz)
    roof = (38-y)/dy
    cap = plane(roof, z+roof*dz < 5)
    ground = (.5-y)/dy
    deck = (6-y)/dy
    slope = 5.5/11.88
    ramp = (.5+(15-z)*slope-y)/(dy+dz*slope)
    rz = z+ramp*dz
    stairs = plane(ramp, (rz >= 3.12) & (rz <= 15))
    floor = np.minimum(plane(ground, z+ground*dz >= 15), plane(deck, z+deck*dz <= 3.12))
    dist = np.minimum(np.minimum(wall, cap), np.minimum(floor, stairs))
    nx = np.zeros_like(dist)
    ny = (dist == floor)*1. + (dist == stairs)/np.hypot(1, slope)
    nz = (dist == wall)*1. + (dist == stairs)*slope/np.hypot(1, slope)
    a = dx*dx+dz*dz
    for centre in (-10.85, -7.15, -1.85, 1.85, 7.15, 10.85):
        px = x-centre
        b = px*dx+z*dz
        for radius, bottom, top in [(1.68, 6, 8), (1.43, 8, 38)]:
            det = b*b-a*(px*px+z*z-radius*radius)
            t = (-b-np.sqrt(np.maximum(0, det)))/a
            h = y+t*dy
            hit = (det >= 0) & (t > .002) & (t < dist) & (h >= bottom) & (h <= top)
            nx = np.where(hit, (px+t*dx)/radius, nx)
            ny = np.where(hit, 0, ny)
            nz = np.where(hit, (z+t*dz)/radius, nz)
            dist = np.where(hit, t, dist)
    return dist, nx, ny, nz


def bake(n=64, samples=512):
    # Cosine-weighted, deterministic hemisphere. Each texel stores openness
    # and two single-bounce form factors, independent of solar colour/power.
    i = np.arange(samples)+.5
    r = np.sqrt(i/samples)
    a = i*np.pi*(3-np.sqrt(5))
    u, v, w = r*np.cos(a), r*np.sin(a), np.sqrt(1-r*r)
    s = (np.arange(n)[:, None]+.5)/n
    angle = np.arctan2(-190, 4155)
    result = []
    for band in range(4):
        for t in (np.arange(n)+.5)/n:
            if band < 2:
                x = (s-.5)*9
                z = -5+20*t if band == 0 else 3.12+11.88*t
                y = min(6, .5+(15-z)*5.5/11.88)
                dx, dy, dz = (u, w, v) if band == 0 else (u, v, w)
                # The riser samples the view out over the tread.
                if band == 1:
                    z += .18
            else:
                sn, cs = np.sin(2*np.pi*s), np.cos(2*np.pi*s)
                radius, y = (1.44, 8+28*t) if band == 2 else (1.69, 6+2*t)
                x, z = 1.85+radius*sn, radius*cs
                dx, dy, dz = cs*u+sn*w, v, cs*w-sn*u
            dist, nx, ny, nz = trace(x, y, z, dx, dy, dz)
            sky = dist >= 1e4
            light = [sky.mean(axis=1)]
            # Sun directions match src/lighting.js, rotated into the hall frame.
            for east, up, south in [(.68, 1, .6), (-1, .43, .48)]:
                sun = np.array([east*np.cos(angle)-south*np.sin(angle), up,
                                south*np.cos(angle)+east*np.sin(angle)])
                sx, sy, sz = sun/np.linalg.norm(sun)
                cosine = nx*sx+ny*sy+nz*sz
                use = (~sky) & (cosine > 0)
                px = (x+dist*dx+.01*nx)[use]
                py = (y+dist*dy+.01*ny)[use]
                pz = (z+dist*dz+.01*nz)[use]
                visible = trace((px+4.5)%9-4.5, py, pz, sx, sy, sz)[0] >= 1e4
                energy = np.zeros_like(dist)
                energy[use] = cosine[use]*visible
                light.append(energy.mean(axis=1))
            result.append(light)
    save('bounce.png', np.array(result).transpose(1, 0, 2))


if __name__ == '__main__':
    travertine()
    bake()
