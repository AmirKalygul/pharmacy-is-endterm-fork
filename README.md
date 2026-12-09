# MedLife Pharmacy (local version, SQLite)

A pharmacy website prototype with its own local SQLite database. Nothing is stored online.
**Nothing needs to be installed.** The zip includes Node.js (folder `runtime`) and a ready-made database (`data/medlife.db`).

## Run it
1. Unzip the whole folder anywhere (do not run the files from inside the zip viewer).
2. Start it:
   - **Windows:** double-click `start.bat`
   - **Mac:** double-click `start.command` (or run `sh start.sh` in Terminal)
   - **Linux:** run `./start.sh`
3. Your browser opens at http://localhost:3000. Keep the black window open while you use the site. Press Ctrl+C or close the window to stop.

Notes:
- Windows may show a blue "Windows protected your PC" box the first time. Click "More info", then "Run anyway".
- Mac: the bundled Node.js is the Intel version. On Apple Silicon Macs it needs Rosetta, which macOS offers to install the first time. If macOS blocks the files, right-click `start.command`, choose Open, then confirm.

## Logins
| Email | Role |
|---|---|
| manager@kbtu.kz | Manager |
| staff1@kbtu.kz to staff4@kbtu.kz | Pharmacist |

Password for all five: `medlife12345`

Managers also see Reports and can delete medicines. Pharmacists can sell, edit stock and record deliveries.

## The database: `data/medlife.db`
Tables:
- `accounts`: email, role, salted password hash (never the plain password)
- `meds`: medicines and current stock, updated after every sale, delivery or edit
- `carts`: each user's pickup list, restored when they log in again
- `sales` and `sale_lines`: every completed sale, used for the reports

A sale is one all-or-nothing transaction: stock is reduced and the sale is recorded together, or nothing changes.
You can open `medlife.db` with any SQLite viewer, for example DB Browser for SQLite.

To move your data to another PC, copy the `data` folder. To reset to the starting data, stop the server and delete `data/medlife.db`: a fresh one is created on the next start.

## Useful commands (run in a terminal inside this folder)
- Change a password: `runtime\win-x64\node.exe server.js setpw manager@kbtu.kz NewPassword123` (Mac: `runtime/mac-x64/node`, Linux: `runtime/linux-x64/node`)
- Use another port: set `PORT=3001` before starting. Let other devices open it: set `HOST=0.0.0.0` (only on a network you trust: the site uses plain HTTP).

## Files
- `server.js`: the server, the API and the database logic
- `public/index.html`: the website
- `data/medlife.db`: the database
- `runtime/`: bundled Node.js 22 for Windows, Mac and Linux (see `LICENSE-Node.txt`)
