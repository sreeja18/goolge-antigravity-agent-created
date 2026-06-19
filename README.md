# 📊 BigQuery Release Notes Hub & Tweet Composer

A real-time release tracker and social media sharing hub for Google Cloud BigQuery. This application was built using **Intensive Vibe Coding** methodologies with **Google Antigravity (AGY)** as part of the **kaggle-google : Intensive Vibe Coding Course With Google**.

---

## 🚀 The Vibe Coding Experience

This repository is a product of **Vibe Coding**—where the human developer guides the design aesthetic, specifies functionality, and governs the application flow, while the agentic AI assistant **Google Antigravity** handles the technical implementation:
- **Human Role (Architect & Director)**: Defined the layout expectations, directed a dark-mode neon color scheme, requested RSS feed ingestion from Google Cloud, and conceptualized the selective tweet formatting.
- **AI Agent Role (Google Antigravity)**: Parsed Google's Atom XML feed, engineered a clean template renderer in Flask, built a responsive layout with custom vanilla CSS and JS, and developed a Twitter length-calculation engine.

---

## ⚡ Key Features

- **Live XML Feed Ingestor**: Fetches updates directly from the official [Google Cloud BigQuery RSS Feed](https://docs.cloud.google.com/feeds/bigquery-release-notes.xml).
- **Beautiful Release Timeline**: Groups updates by date and styles them based on categories (*Features*, *Issues*, *Announcements*).
- **Feed Stats Dashboard**: Displays real-time counts of features, announcements, and issues parsed from the feed.
- **Smart Tweet Composer**:
  - Click any card to load the tweet composition drawer.
  - Choose between multiple formatting styles (**Standard**, **Minimalist**, and **Promo 🔥**).
  - Toggle hashtags (`#BigQuery`, `#GoogleCloud`, `#DataEngineering`) with automatic text regeneration.
  - Twitter character counter that accurately models Twitter's URL shortening behavior (treating the release note link as exactly 23 characters).
  - Immediate Web Share Intent redirection to X (Twitter).

---

## 🛠️ Tech Stack

- **Backend**: Python Flask, Requests, BeautifulSoup4
- **Frontend**: Plain Vanilla HTML5, Vanilla CSS3 (Glassmorphism), Vanilla JavaScript (ES6)
- **Data Source**: Google Cloud Atom XML Feed

---

## 📦 Local Setup and Run

### 1. Prerequisites
Ensure you have Python 3 installed.

### 2. Install Dependencies
Run the following from the root directory to activate the virtual environment and install packages:
```bash
python3 -m venv venv
source venv/bin/activate
pip install -r requirements.txt
```

### 3. Run the App
Start the Flask development server:
```bash
python app.py
```
Open **[http://localhost:5001](http://localhost:5001)** in your browser.

---

## 🤝 Credits & Acknowledgements

Created as part of the **kaggle-google : Intensive Vibe Coding Course With Google**.
- **Developer**: [sreeja18](https://github.com/sreeja18)
- **AI Assistant**: Google Antigravity 🧪
