"""江潮入城 · original 60-second instrumental cue for the Chongchuan tour.

Render with Python 3.10+, NumPy and SciPy. No samples, MIDI files, or network
access are needed. Every oscillator, percussion transient, and reverb tail is
created here. Stereo output is written next to this script.
"""
from pathlib import Path
import numpy as np
from scipy import signal
from scipy.io.wavfile import write

SR = 48000
BEAT = 60 / 96
N = 60 * SR
TAU = np.pi * 2
rng = np.random.default_rng(4812)
mix = np.zeros((N, 2))
send = np.zeros_like(mix)


def ramp(x):
    a = np.clip(x, 0, 1)
    return a * a * (3 - 2 * a)


def freq(note):
    return 440 * 2 ** ((note - 69) / 12)


def band(x, low, high, rate=SR):
    filt = signal.butter(2, [low, high], btype="bandpass", fs=rate, output="sos")
    return signal.sosfilt(filt, x)


def place(beat, x, gain, pan=0, room=.4, jitter=.008):
    start = max(0, round((beat * BEAT + rng.uniform(-jitter, jitter)) * SR))
    end = min(start + len(x), N)
    if start >= end:
        return
    theta = (pan + 1) * np.pi / 4
    left, right = np.cos(theta) * gain, np.sin(theta) * gain
    s = x[:end-start]
    mix[start:end, 0] += s * left
    mix[start:end, 1] += s * right
    if room:
        send[start:end, 0] += s * left * room
        send[start:end, 1] += s * right * room


def string(beat, note, weight=1., bend=0., lead=True):
    # Dispersive string. Higher partials lose energy faster; the plucking
    # point suppresses selected harmonics. Finger pressure bends the pitch.
    f = freq(note) * rng.uniform(.999, 1.001)
    length = (1.07 if lead else .73) * (285 / f) ** .27
    t = np.arange(int(SR * 3.1 * length)) / SR
    pressure = .015 * np.exp(-t/.027) + .0015 * np.sin(30*t) * ramp((t-.14)/.35)
    pressure += bend * .0588 * ramp((t-.095)/.18) * ramp((.84-t)/.24)
    phase = TAU * f * (t + np.cumsum(pressure)/SR)
    point = rng.uniform(.125, .183)
    out = np.zeros_like(t)
    for h in range(1, 12 if lead else 8):
        a = np.sin(np.pi*h*point) / (h**1.52 * np.sin(np.pi*point))
        decay = np.exp(-t * (1.33 + h**1.35 * .23) / length)
        ph = phase * h * np.sqrt(1 + 5e-5*h*h)
        out += a * decay * np.sin(ph + .07*h)
    # Short wood and nail transient at the start of each note.
    k = min(len(out), int(SR*.078))
    r = t[:k]
    nail = band(rng.normal(size=k), 750, 4900)
    out[:k] += (.34*nail + .07*np.sin(TAU*807*r)) * np.exp(-r/.012)
    out *= ramp(t/.004) * ramp((t[-1]-t)/.086)
    vol = (.166 if lead else .074) * weight * rng.uniform(.94, 1.04)
    pan = rng.uniform(-.18, .1) if lead else rng.uniform(.14, .49)
    place(beat, out, vol, pan, .57 if lead else .39)


def choir(beat, notes, energy, tail=False):
    # A pair of lightly detuned bowed sections. Band-limited harmonics
    # below 4 kHz make it possible to synthesize at quarter rate.
    rate = SR // 4
    dur = 4.92 if tail else 3.74
    t = np.arange(int(dur*rate))/rate
    fade = ramp(t/.77) * ramp((dur-t)/(2.7 if tail else 1.36))
    for ch in [-1, 1]:
        x = np.zeros_like(t)
        for j, note in enumerate(notes):
            f = freq(note) * (1 + ch * rng.uniform(.0012, .003))
            ph = TAU*f*t + rng.uniform(0, TAU) + .064*np.sin(TAU*t*(4.7+.3*j))
            u = np.sin(ph) + .27*np.sin(ph*2) + .121*np.cos(ph*3) + .052*np.sin(ph*5)
            x += u*(1+.12*np.sin(t*3+j)) / (1 + j*.15)
        v = signal.resample_poly(x*fade, 4, 1)
        place(beat-.46, v, .039*energy, ch*.77, .48)


def bass(beat, note, level):
    t = np.arange(int(SR*2.8))/SR
    p = TAU*freq(note)*t
    x = np.sin(p) + .29*np.sin(p*2+.17) + .114*np.sin(p*3)
    x *= ramp(t/.061)*np.exp(-t*.62)*ramp((2.77-t)/.68)
    place(beat, x, .138*level, 0, .044)


def reed(beat, note, duration, level):
    # Soft, breath-driven answering line with a short rising attack.
    d = BEAT*duration+.097
    t = np.arange(round(d*SR))/SR
    p = TAU*freq(note)*(t+.0018*np.exp(-t/.042))
    p += .22*np.sin(TAU*5.18*t)*ramp(t/.32)
    x = np.sin(p)+.19*np.sin(2*p+.24)+.08*np.sin(3*p)
    x += .16 * band(rng.normal(size=len(t)), 830, 3050)
    x *= ramp(t/.107)*ramp((d-t)/.162)*(.88+.09*np.sin(t*9.4))
    place(beat, x, .092*level, -.31, .71)


def pulse(beat, level, kind):
    t = np.arange(int(SR*.54))/SR
    n = rng.normal(size=len(t))
    if kind == 'drum':
        x = np.sin(TAU*(61*t+2.6*(1-np.exp(-t/.033))))*np.exp(-t/.128)
        x += .53*band(n, 110, 790)*np.exp(-t/.032)
        gain, pan = .18, 0
    elif kind == 'rim':
        x = .32*np.sin(TAU*488*t)*np.exp(-t/.034)
        x += band(n, 450, 2200)*np.exp(-t/.041)
        gain, pan = .095, -.25
    else:
        x = band(n, 3200, 8400)*np.exp(-t/.047)
        gain, pan = .051, .43
    place(beat, x*ramp(t/.003)*ramp((.54-t)/.07), level*gain, pan, .13)


# Each row is four beats. The lower strings and keyboard share this voicing.
chords = {
    'D': (38, [50, 57, 62, 66, 69]),
    'G': (31, [50, 55, 59, 62, 69]),
    'B': (35, [47, 54, 57, 62, 66]),
    'A': (33, [52, 57, 62, 64, 69]),
    'F': (30, [49, 54, 57, 61, 64]),
    'E': (40, [52, 55, 59, 62, 66]),
    'I': (33, [50, 57, 62, 66, 71]),
}
progression = 'DGBA' 'DGFA' 'BFEA' 'GDBA' 'BFGI' 'EGDD'
dynamics = [.42,.55,.61,.72, .8,.8,.75,.86, .86,.88,.94,.81,
            .97,1,.91,1., 1.,.95,1.,.94, .76,.68,.61,.32]
patterns = [
    [(0,0),(1,2),(1.5,3),(2.5,1),(3.5,2)],
    [(0,1),(.5,2),(1.5,4),(2,3),(3,2)],
    [(0,0),(.75,1),(1.5,2),(2,4),(2.5,3),(3.5,1)],
    [(0,1),(1,2),(1.5,3),(2.5,4),(3,3),(3.5,2)],
]
for bar, key in enumerate(progression):
    b = bar*4
    root, chord = chords[key]
    energy = dynamics[bar]
    if bar == 23:
        break
    choir(b, chord, energy, bar==22)
    bass(b, root, energy)
    if bar in (0, 1, 22):
        for j in range(5):
            string(b+j*.088, chord[j], .81, lead=False)
    else:
        for step, j in patterns[bar % 4]:
            string(b+step, chord[j], energy*(.8 if j>1 else 1.16), lead=False)
    if 4 <= bar < 21:
        for off, strength in [(0,1),(2.5,.54)]:
            pulse(b+off, strength*energy, 'drum')
        for off in ([1,3] if bar>=8 else [3]):
            pulse(b+off, energy*.71, 'rim')
        for j in range(4):
            pulse(b+j+.51, energy*(.66 if j%2 else .37), 'brush')

# Independent plucked and reed melodies. Note names use MIDI pitch numbers.
# Tuples contain beat within the measure, pitch, articulation and optional bend.
melody = [
    [(.54,69,.74),(1.5,71,.8),(2,74,1,.07),(3.37,76,.65)],
    [(0,74,.98),(1,71,.77),(1.54,69,.7),(2,66,.84,.48)],
    [(0,62,.72),(.54,66,.81),(1.5,69,.74),(2,71,.97,.19),(3.5,66,.55)],
    [(0,64,.97),(2.47,62,.69),(3,64,.72),(3.54,66,.74)],
    [(0,69,1),(1.5,66,.78),(2,69,.91),(2.75,71,.72),(3,74,1)],
    [(.5,76,.84,.24),(1.5,74,1),(2,71,.93),(3.5,69,.71)],
    [(0,66,.95),(1,64,.84),(1.5,66,.77),(2.5,69,.95),(3.49,71,.78)],
    [(0,69,.96,.34),(1.5,64,.78),(2.5,62,.8),(3.5,64,.66)],
    [(0,66,1),(1,71,.96),(1.54,74,.84),(2,76,1,.4),(3,74,.72)],
    [(.02,69,.95),(1,66,.73),(1.5,64,.74),(2.52,66,.93),(3.5,69,.73)],
    [(0,71,1),(1,74,.86),(1.47,71,.73),(2,69,.91),(3,66,.81)],
    [(0,64,.94,.28),(2,69,.79),(3.48,71,.73)],
    [(0,74,.95),(2,71,.86),(2.51,69,.7),(3,66,.84)],
    [(0,62,.79),(1.51,66,.82),(2,69,.96),(3.5,74,.69)],
    [(0,71,1,.32),(1,69,.85),(2.49,66,.84),(3,62,.71)],
    [(0,64,.9),(1.5,69,.97),(2.75,71,.8),(3,74,.9),(3.5,76,.78)],
    [(0,78,1),(1.5,76,.96),(2,74,.84),(2.5,71,.75),(3.5,69,.81)],
    [(0,66,1),(1,69,.83),(1.5,74,.96),(2.5,76,.86),(3,74,.97)],
    [(0,71,1,.22),(1,69,.8),(2,66,.92),(3.52,64,.74)],
    [(0,62,.94),(1.5,66,.79),(2,69,.93),(3.5,71,.75)],
    [(0,74,.91),(1.52,71,.74),(2,69,.78),(3.54,66,.74)],
    [(0,64,.8),(1,62,.7),(1.5,64,.72),(2,66,.88,.25),(3.5,69,.76)],
    [(0,62,.85),(.16,69,.74),(.39,74,.88)],
]
for bar, notes in enumerate(melody):
    for event in notes:
        step, key, strength, *bend = event
        string(bar*4+step, key, strength, bend[0] if bend else 0)

for time, pitch, duration in [
        (47.5,69,.5),(48,71,1.4),(49.5,74,.5),(50,76,1.85),
        (52,74,2.2),(54.5,69,.45),(55,66,.85),(56,69,1.28),
        (57.5,71,.5),(58,74,1.85),(60,76,1.25),(61.5,74,1.76),
        (64,71,2.28),(66.5,69,1.3),(68,66,1.8),(70,64,1.82),
        (72,62,2.47),(75,66,.95),(76,69,2.7)]:
    reed(time, pitch, duration, .94)

# A small hall with discrete early reflections and a low-passed diffuse tail.
for ch in (0,1):
    dt = np.arange(SR*3)/SR
    ir = band(rng.normal(size=len(dt)), 150, 4700)
    ir *= ramp((dt-.019)/.053)*np.exp(-dt*2.65)
    ir *= .37 / np.linalg.norm(ir)
    for ms, strength in [(31,.19),(58,.14),(94,.078)]:
        ir[round((ms+ch*11)*SR/1000)] += strength
    mix[:,ch] += signal.oaconvolve(send[:,ch]+.34*send[:,1-ch],ir)[:N]
    for ms, level in [(468,.105),(937,.049)]:
        k = int(SR * (ms+ch*19) / 1000)
        mix[k:,ch] += send[:-k,1-ch]*level

mix = signal.sosfilt(signal.butter(2,29,'highpass',fs=SR,output='sos'),mix,axis=0)
t = np.arange(N)/SR
mix *= (ramp(t/.045)*ramp((60-t)/1.78))[:,None]
mix = .89 * np.tanh(mix * 1.26)
out = Path(__file__).with_name('demo-score.wav')
write(out, SR, np.rint(mix*32767).astype('<i2'))
print(out.name, len(mix)/SR, 's', 'peak', 20*np.log10(np.max(np.abs(mix))), 'dBFS')
