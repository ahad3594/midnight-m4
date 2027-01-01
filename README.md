# MIDNIGHT M4 — Beyond the machine
**v0.3 · Engineering journey · Ace × Leon**

An independent, interactive BMW M4 Competition G82 fan tribute, made as a personal gift for Leon.

## Run
This is a static website. No build step, backend, API key, npm installation or external dependency required. Open `index.html` or serve the extracted directory:
```bash
python3 -m http.server 8080
```
Open http://localhost:8080. A web server is recommended for decoding the exhaust loop.

## Explore
Enter the experience to start in **live 3D**. Scroll over the model to progress through **25 engineering stops**:
- Exterior, nose, body-shell disassembly
- Personalized cabin and interior
- Chassis, wheel/tyre, brakes, front strut and five-link rear suspension
- S58 assembly, closed-deck six-cylinder block, pistons/connecting rods, crankshaft, 24-valve head, twin turbochargers, intake/charge cooling, fuel rail and oil/cooling systems
- Eight-speed automatic cutaway (planetary gearsets), M xDrive transfer clutch, Active M Differential and exhaust
- Reassembled car and the personal dedication

Drag to orbit; Shift + scroll or +/- to zoom; use the timeline, component dropdown, arrows, or keyboard arrow keys/Page Up/Page Down to jump. Use the local separation slider at a component stop to move the parts toward/away from assembly. Some parts have an illustrative animation that can be paused. Each stop includes BMW technical facts, a source link and, where relevant, a modelling note.

Cinematic mode presents reference-inspired generated artwork for the associated system. The personalized cabin contains Ace's cropped original portrait and Leon's supplied cropped logo on 3D avatars; the related cinematic cabin shows both seated together. The cinematic imagery is generated, not an authentic photograph of a meeting.

## Drive
| Key | Action |
| --- | --- |
| I | Ignition |
| W / Up | Accelerator |
| S / Down / Space | Brake |
| A / D | Steer |
| Q / E | Shift down / up |
| C | Chase, bonnet or cockpit camera |

Start the engine first. Choose automatic/manual transmission, three drive profiles, camera view and the standard 250 km/h limiter or optional M Driver's Package 290 km/h limiter. Actual BMW gear ratios and final-drive ratio are used as references, but the driving simulation is simplified. On-screen controls also work with a touch device. Engine sound is a generated exhaust loop plus real-time synthesized harmonics, gear-shift transients and wind noise.

## GitHub Pages deployment
1. Create a public repository named `midnight-m4`.
2. Extract the ZIP and upload the files and the `assets/` folder to the repository root, not the ZIP itself.
3. In **Settings → Pages → Build and deployment**, choose **Deploy from a branch**, then `main` and `/(root)`.
4. Save. Open the Pages URL shown by GitHub after deployment is complete.

Alternatively, from Ubuntu in the extracted folder, after authenticating the GitHub CLI:
```bash
git init -b main
git add .
git commit -m "Build Midnight M4 engineering experience"
gh repo create midnight-m4 --public --source=. --remote=origin --push
```
Enable Pages in Settings afterward. All links and assets use relative paths, so Pages project subpaths work.

## Sources / specification
The supplied car image establishes visual direction, not an exact production year. The project uses the refreshed 2024 M4 Competition Coupé with M xDrive as its technical reference. The specifications are based primarily on these manufacturer sources:
- [BMW technical data, January 2024, xDrive pp. 5–6](https://www.press.bmwgroup.com/united-kingdom/article/attachment/T0439398EN_GB/611178)
- [BMW M4 engineering description, January 2024](https://www.press.bmwgroup.com/slovak/article/attachment/T0439332SK/610953)
- [BMW M S58 engine information](https://www.bmw-m.com/de/topics/magazine-article-pool/m-engines.html.html)
- [BMW M xDrive](https://www.bmw-m.com/en/topics/magazine-article-pool/m-xdrive-bmw-m3-bmw-m4.html)

## Realism and limitations
- All interactive 3D meshes are original procedural approximations designed for the web, not photoreal CAD/scan assets. The cutaways and component placement are educational, not factory blueprints or service guidance. Gearset internal arrangement and motions are schematic. No game rips or third-party CAD models are included.
- The supplied personalized images are represented as cropped texture cards on distinct illustrative avatars. Cinematic artwork is a higher-fidelity generated illustration, not a manufacturer photograph or accurate component drawing.
- The real-time engine/exhaust signal is sound design, not an authentic BMW recording. Driving physics, timing and handling are approximate.
- The renderer uses WebGL when available with a CPU Canvas 3D fallback, which is less smooth and lower fidelity. Real GPU and mobile performance require user-device testing.
- The cropped personalized assets may be accessible to anyone in a public repository/Pages website. The original Discord screenshot, full personal source photo, original car reference photograph and account details are excluded.

BMW and M4 identify the actual vehicle in an unofficial fan tribute. Not affiliated with or endorsed by BMW.
