# pharmacy-is-endterm
Endterm group project: IS for a pharmacy

## 1. Project Overview

The Pharmacy Management Information System (PMIS) is a student project developed as part of the Business Fundamentals for Information Systems course.

The project aims to improve pharmacy operations by providing a centralized system for managing medicine inventory, processing sales, monitoring expiration dates, and analyzing business performance.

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

## 9. Project Deliverables

- Business analysis and requirements.
- BPMN process diagrams.
- Entity Relationship Diagram (ERD).
- System Architecture Diagram.
- Working application prototype.
- Dataset and SQL queries.
- BI Dashboard.
- AI Proof of Concept.
- Final project report and presentation.

## 10. Course Information

**Course:** Business Fundamentals for Information Systems

**Project:** Endterm Group Project

**Project Type:** Group Project (4 Members)
