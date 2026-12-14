# Copies Focal's analysis engine into js/focal/. Run from the Shutterpath folder: python3 tools/sync-focal.py ../Focal
import shutil, sys, os
src = sys.argv[1] if len(sys.argv) > 1 else '../Focal'
here = os.path.join(os.path.dirname(__file__), '..', 'js')
for name in ['analyze', 'checks', 'exif', 'geometry', 'impact', 'intent', 'people', 'pixels', 'scene', 'scenes', 'settings']:
    shutil.copy(os.path.join(src, 'js', name + '.js'), os.path.join(here, 'focal', name + '.js'))
shutil.copy(os.path.join(src, 'js', 'bridge.js'), os.path.join(here, 'bridge.js'))
