# Nexeta OS Services

> A multi-tenant Service Management platform to manage leads, customers, jobs, quotes, invoices, and payments from one dashboard.

![Status](https://img.shields.io/badge/status-MVP-blue)
![Version](https://img.shields.io/badge/version-v0.1-green)
![Backend](https://img.shields.io/badge/backend-Appwrite%20Cloud-red)

## Overview

Nexeta OS is a real-time operational dashboard built for service-based businesses and consulting workspaces. Each business gets its own isolated workspace (tenant), where it can track customers, schedule jobs, send quotes, generate invoices, and monitor collections and outstanding payments.
## Screenshots
<img width="2528" height="1194" alt="Screenshot 2026-12-31 140359" src="https://github.com/user-attachments/assets/1dd8fc10-8340-4262-97b8-27daf06efcfa" />

## Features

- **Dashboard** - Real-time KPIs: Customers, Active Jobs, Today's Jobs, Collected, Outstanding, and Open Leads
- **Leads** - Capture and track pending leads and quotes
- **Customers** - Manage registered clients
- **Services** - Define the services your business offers
- **Team** - Manage team members in the workspace
- **Jobs** - Track jobs in progress, queued, and scheduled
- **Calendar** - View scheduled dispatch jobs
- **Quotes** - Create and send quotes to clients
- **Invoices** - Convert quotes into invoices and track them in real time
- **Payments** - Record cash collected and unpaid invoices
- **Reports** - Coming soon
- **Settings** - Workspace configuration
- **Multi-Tenant Architecture** - Every workspace's data stays separate
- **Global Search** - Search leads, customers, jobs, quotes, and invoices

## Tech Stack

- **Frontend:** HTML, CSS, JavaScript
- **Backend / Database:** Appwrite Cloud
- **Authentication:** Appwrite Auth

## Getting Started

### Prerequisites

- An Appwrite Cloud account
- A modern web browser

### Installation

```bash
git clone https://github.com/nexetadm-web/nexeta-os-services.git
cd nexeta-os-services
```

### Configuration

Create a `config.js` file and add your Appwrite project details:

```js
const APPWRITE_ENDPOINT = "https://cloud.appwrite.io/v1";
const APPWRITE_PROJECT_ID = "your-project-id";
const APPWRITE_DATABASE_ID = "your-database-id";
```

> Never commit your API keys or secrets to GitHub.

### Run Locally

Open `index.html` in your browser, or run a local server:

```bash
npx serve .
```

## Project Structure

```
nexeta-os-services/
├── index.html
├── css/
├── js/
├── assets/
└── README.md
```

## Roadmap

- [x] Dashboard with live KPIs
- [x] Leads, Customers, and Jobs modules
- [x] Quotes and Invoices
- [ ] Reports module
- [ ] Email / WhatsApp notifications
- [ ] Online payments
- [ ] Mobile app

## Author

**Naveed Bhatti**

## License

This project is for educational and portfolio purposes.
