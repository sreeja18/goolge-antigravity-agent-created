import xml.etree.ElementTree as ET
import requests
from bs4 import BeautifulSoup
from flask import Flask, jsonify, render_template

app = Flask(__name__)

FEED_URL = "https://docs.cloud.google.com/feeds/bigquery-release-notes.xml"
NAMESPACE = {'atom': 'http://www.w3.org/2005/Atom'}

def parse_entry_html(html_str):
    """
    Parses the CDATA HTML content from a release note entry.
    Splits the content into separate sub-updates based on <h3> tags.
    Each sub-update retains its HTML markup for rendering.
    """
    if not html_str:
        return []
        
    soup = BeautifulSoup(html_str, 'html.parser')
    updates = []
    
    current_type = "Update"
    current_content = []
    
    for element in soup.contents:
        if element.name is None:
            text = str(element).strip()
            if text:
                current_content.append(str(element))
            continue
            
        if element.name == 'h3':
            if current_content or current_type != "Update":
                content_html = "".join(current_content).strip()
                if content_html:
                    updates.append({
                        'type': current_type,
                        'content': content_html
                    })
            current_type = element.get_text().strip()
            current_content = []
        else:
            current_content.append(str(element))
            
    if current_content or current_type != "Update":
        content_html = "".join(current_content).strip()
        if content_html:
            updates.append({
                'type': current_type,
                'content': content_html
            })
            
    if not updates:
        updates.append({
            'type': 'Update',
            'content': html_str.strip()
        })
        
    return updates

@app.route('/')
def index():
    return render_template('index.html')

@app.route('/api/release-notes')
def get_release_notes():
    try:
        # Fetching release notes from Google Cloud Feeds
        response = requests.get(FEED_URL, timeout=15)
        response.raise_for_status()
        
        # Parse XML
        root = ET.fromstring(response.content)
        entries = []
        
        for entry_elem in root.findall('atom:entry', NAMESPACE):
            title_elem = entry_elem.find('atom:title', NAMESPACE)
            id_elem = entry_elem.find('atom:id', NAMESPACE)
            updated_elem = entry_elem.find('atom:updated', NAMESPACE)
            
            # Find alternative link
            link_elem = entry_elem.find("atom:link[@rel='alternate']", NAMESPACE)
            if link_elem is None:
                link_elem = entry_elem.find('atom:link', NAMESPACE)
                
            content_elem = entry_elem.find('atom:content', NAMESPACE)
            
            title = title_elem.text if title_elem is not None else ""
            entry_id = id_elem.text if id_elem is not None else ""
            updated = updated_elem.text if updated_elem is not None else ""
            link = link_elem.get('href') if link_elem is not None else ""
            content_html = content_elem.text if content_elem is not None else ""
            
            # Parse sub-updates (Feature, Issue, Announcement, etc.)
            updates = parse_entry_html(content_html)
            
            entries.append({
                'id': entry_id,
                'date': title,  # Typically holds the formatted date, e.g., "June 17, 2026"
                'updated': updated,
                'link': link,
                'updates': updates
            })
            
        return jsonify({
            'status': 'success',
            'data': entries
        })
    except Exception as e:
        return jsonify({
            'status': 'error',
            'message': str(e)
        }), 500

if __name__ == '__main__':
    app.run(debug=True, host='0.0.0.0', port=5001)
