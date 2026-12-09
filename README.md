# pharmacy-is-endterm
Endterm group project: IS for a pharmacy
# MedLife Pharmacy (local version, SQLite)

## 1. Project Overview
A pharmacy website prototype with its own local SQLite database. Nothing is stored online.
**Nothing needs to be installed.** The zip includes Node.js (folder `runtime`) and a ready-made database (`data/medlife.db`).

The Pharmacy Management Information System (PMIS) is a student project developed as part of the Business Fundamentals for Information Systems course.
## Run it
1. Unzip the whole folder anywhere (do not run the files from inside the zip viewer).
2. Start it:
   - **Windows:** double-click `start.bat`
   - **Mac:** double-click `start.command` (or run `sh start.sh` in Terminal)
   - **Linux:** run `./start.sh`
3. Your browser opens at http://localhost:3000. Keep the black window open while you use the site. Press Ctrl+C or close the window to stop.

The project aims to improve pharmacy operations by providing a centralized system for managing medicine inventory, processing sales, monitoring expiration dates, and analyzing business performance.
Notes:
- Windows may show a blue "Windows protected your PC" box the first time. Click "More info", then "Run anyway".
- Mac: the bundled Node.js is the Intel version. On Apple Silicon Macs it needs Rosetta, which macOS offers to install the first time. If macOS blocks the files, right-click `start.command`, choose Open, then confirm.

## 2. Business Problem

Pharmacies may face several operational challenges, including:

- Difficulty tracking medicine inventory.
- Shortages of popular medicines.
- Risk of medicines expiring before being sold.
- Time-consuming manual sales and inventory management.
- Lack of data for making informed business decisions.

Our system aims to address these challenges through digital inventory management, automated stock updates, and business analytics.

## 3. Project Objectives

- Improve inventory management.
- Simplify sales processing.
- Monitor medicine expiration dates.
- Identify medicines with low stock levels.
- Support business decisions through data analysis.
- Explore AI-based medicine demand forecasting.

## 4. Main Features

The planned system includes the following features:

- **Medicine Management:** Add, update, view, and manage medicine information.
- **Sales Management:** Register customer purchases and automatically update inventory.
- **Inventory Alerts:** Identify medicines with low stock levels and approaching expiration dates.
- **BI Dashboard:** Display key business performance indicators and sales analytics.
- **AI Demand Forecasting:** Predict future medicine demand based on historical sales data.

## 5. Technologies Used

| Technology | Purpose |
## Logins
| Email | Role |
|---|---|
| Python | Main programming language |
| Streamlit | Web application interface |
| PostgreSQL | Database management |
| Pandas | Data processing and analysis |
| Plotly | Data visualization |
| Scikit-learn | Machine learning and demand forecasting |
| Git & GitHub | Version control and teamwork |


## 6. Database

The system uses a relational database with the following main tables:

- Medicines
- Suppliers
- Customers
- Employees
- Sales
- Sale_Items

The database stores medicine information, supplier details, customer records, employee information, and sales transactions.

## 7. How to Run the Project

### Prerequisites
| manager@kbtu.kz | Manager |
| staff1@kbtu.kz to staff4@kbtu.kz | Pharmacist |

- Python 3.10 or higher
- PostgreSQL
- Git

### Installation

1. Clone the repository:

```bash
git clone https://github.com/ayaulvm/pharmacy-is-endterm
```

2. Navigate to the project directory:

```bash
cd pharmacy-system
```

3. Create and activate a virtual environment:

```bash
python3 -m venv .venv
source .venv/bin/activate
```

4. Install dependencies:

```bash
pip install -r requirements.txt
```

5. Configure the database connection using your local environment variables.

6. Run the application:

```bash
streamlit run backend/app.py
```

*Note: The database must be configured and initialized before starting the application.*

## 8. Team Members

| Team Member | Responsibility |
|---|---|
| Kalygul Amir| Business Analysis and Requirements |
| Gizatulina Ayaulym| System Design and Diagrams |
| Member 3 | Application Development and Database |
| Member 4 | BI Dashboard and AI Component |
Password for all five: `medlife12345`

## 9. Project Deliverables
Managers also see Reports and can delete medicines. Pharmacists can sell, edit stock and record deliveries.

- Business analysis and requirements.
- BPMN process diagrams.
- Entity Relationship Diagram (ERD).
- System Architecture Diagram.
- Working application prototype.
- Dataset and SQL queries.
- BI Dashboard.
- AI Proof of Concept.
- Final project report and presentation.
## The database: `data/medlife.db`
Tables:
- `accounts`: email, role, salted password hash (never the plain password)
- `meds`: medicines and current stock, updated after every sale, delivery or edit
- `carts`: each user's pickup list, restored when they log in again
- `sales` and `sale_lines`: every completed sale, used for the reports

## 10. Course Information
A sale is one all-or-nothing transaction: stock is reduced and the sale is recorded together, or nothing changes.
You can open `medlife.db` with any SQLite viewer, for example DB Browser for SQLite.

**Course:** Business Fundamentals for Information Systems
To move your data to another PC, copy the `data` folder. To reset to the starting data, stop the server and delete `data/medlife.db`: a fresh one is created on the next start.

**Project:** Endterm Group Project
## Useful commands (run in a terminal inside this folder)
- Change a password: `runtime\win-x64\node.exe server.js setpw manager@kbtu.kz NewPassword123` (Mac: `runtime/mac-x64/node`, Linux: `runtime/linux-x64/node`)
- Use another port: set `PORT=3001` before starting. Let other devices open it: set `HOST=0.0.0.0` (only on a network you trust: the site uses plain HTTP).

**Project Type:** Group Project (4 Members)
## Files
- `server.js`: the server, the API and the database logic
- `public/index.html`: the website
- `data/medlife.db`: the database
- `runtime/`: bundled Node.js 22 for Windows, Mac and Linux (see `LICENSE-Node.txt`)