#!/bin/bash
# usage: coll.sh tag  -> dumps 4 presets, runs blender, prints flagged hits
cd /d/coding/game/tg-wt/mount
timeout 400 uv run --with playwright python models/work/agent/run.py models/work/agent/dumpall.js "http://localhost:8781/?debug&tag=$1" | tail -3
for i in 0 1 2 3; do /d/setup/blender/blender.exe --background --factory-startup --python tools/integrate/bl_collide.py -- models/work/dump_$1_$i.bin models/work/agent/$1_$i.json 0.05 > /dev/null 2>&1; done
python models/work/agent/summ.py $1
