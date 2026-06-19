// -------------------------------------------------------------------------- //
// GLOBAL STATE                                                               //
// -------------------------------------------------------------------------- //
let allReleaseNotes = [];
let filteredReleaseNotes = [];
let activeFilter = 'all';
let searchQuery = '';
let selectedUpdateId = null; // format: 'entryID_updateIndex'

// DOM Elements
const timelineContainer = document.getElementById('timeline');
const loadingState = document.getElementById('feed-loading');
const errorState = document.getElementById('feed-error');
const errorMessage = document.getElementById('error-message');
const refreshBtn = document.getElementById('refresh-btn');
const refreshIcon = document.getElementById('refresh-icon');
const refreshSpinner = document.getElementById('refresh-spinner');
const retryBtn = document.getElementById('retry-btn');
const searchInput = document.getElementById('search-input');
const chips = document.querySelectorAll('.chip');

// Stats elements
const statFeatures = document.getElementById('stat-features');
const statAnnouncements = document.getElementById('stat-announcements');
const statIssues = document.getElementById('stat-issues');
const statOthers = document.getElementById('stat-others');

// Drawer Elements
const tweetDrawer = document.getElementById('tweet-drawer');
const drawerToggle = document.getElementById('drawer-toggle');
const btnCloseDrawer = document.getElementById('btn-close-drawer');
const tweetTextarea = document.getElementById('tweet-textarea');
const charCounter = document.getElementById('char-counter');
const charWarning = document.getElementById('char-warning');
const btnShareTweet = document.getElementById('btn-share-tweet');
const btnClearSelection = document.getElementById('btn-clear-selection');
const hashtagBtns = document.querySelectorAll('.hashtag-btn');
const styleRadios = document.querySelectorAll('input[name="tweet-style"]');

// -------------------------------------------------------------------------- //
// INITIALIZATION & FEED FETCHING                                             //
// -------------------------------------------------------------------------- //
document.addEventListener('DOMContentLoaded', () => {
    fetchReleaseNotes();
    setupEventListeners();
});

function setupEventListeners() {
    // Refresh actions
    refreshBtn.addEventListener('click', fetchReleaseNotes);
    retryBtn.addEventListener('click', fetchReleaseNotes);

    // Search and Filter
    searchInput.addEventListener('input', (e) => {
        searchQuery = e.target.value.toLowerCase();
        applyFiltersAndSearch();
    });

    chips.forEach(chip => {
        chip.addEventListener('click', () => {
            chips.forEach(c => c.classList.remove('active'));
            chip.classList.add('active');
            activeFilter = chip.getAttribute('data-filter');
            applyFiltersAndSearch();
        });
    });

    // Drawer toggles
    drawerToggle.addEventListener('click', toggleDrawer);
    btnCloseDrawer.addEventListener('click', () => {
        deselectAllCards();
        collapseDrawer();
    });

    btnClearSelection.addEventListener('click', () => {
        deselectAllCards();
        collapseDrawer();
    });

    // Hashtag Toggles
    hashtagBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            btn.classList.toggle('active');
            regenerateTweet();
        });
    });

    // Style Selector
    styleRadios.forEach(radio => {
        radio.addEventListener('change', regenerateTweet);
    });

    // Manual typing inside textarea
    tweetTextarea.addEventListener('input', () => {
        updateCharCounter();
        updateTweetShareLink();
    });
}

async function fetchReleaseNotes() {
    showLoading(true);
    showError(false);
    
    try {
        const response = await fetch('/api/release-notes');
        const result = await response.json();
        
        if (result.status === 'success') {
            allReleaseNotes = result.data;
            calculateStats(allReleaseNotes);
            applyFiltersAndSearch();
        } else {
            throw new Error(result.message || 'Failed to fetch release notes.');
        }
    } catch (err) {
        console.error('Error fetching release notes:', err);
        errorMessage.textContent = err.message || 'Could not parse Atom XML feed from Google Cloud.';
        showError(true);
    } finally {
        showLoading(false);
    }
}

// -------------------------------------------------------------------------- //
// FILTERING & RENDERING                                                      //
// -------------------------------------------------------------------------- //
function calculateStats(data) {
    let featuresCount = 0;
    let announcementsCount = 0;
    let issuesCount = 0;
    let othersCount = 0;

    data.forEach(entry => {
        entry.updates.forEach(update => {
            const type = update.type.toLowerCase();
            if (type.includes('feature')) featuresCount++;
            else if (type.includes('announcement')) announcementsCount++;
            else if (type.includes('issue')) issuesCount++;
            else othersCount++;
        });
    });

    statFeatures.textContent = featuresCount;
    statAnnouncements.textContent = announcementsCount;
    statIssues.textContent = issuesCount;
    statOthers.textContent = othersCount;
}

function applyFiltersAndSearch() {
    filteredReleaseNotes = [];

    allReleaseNotes.forEach(entry => {
        // Filter sub-updates
        const matchedUpdates = entry.updates.filter(update => {
            // Category check
            let matchesCategory = false;
            const type = update.type.toLowerCase();
            
            if (activeFilter === 'all') {
                matchesCategory = true;
            } else if (activeFilter === 'other') {
                matchesCategory = !type.includes('feature') && !type.includes('announcement') && !type.includes('issue');
            } else {
                matchesCategory = type.includes(activeFilter.toLowerCase());
            }

            // Search query check
            let matchesSearch = true;
            if (searchQuery) {
                const contentText = stripHtml(update.content).toLowerCase();
                const typeText = update.type.toLowerCase();
                matchesSearch = contentText.includes(searchQuery) || typeText.includes(searchQuery);
            }

            return matchesCategory && matchesSearch;
        });

        if (matchedUpdates.length > 0) {
            // Clone entry with only matching updates
            filteredReleaseNotes.push({
                ...entry,
                updates: matchedUpdates
            });
        }
    });

    renderTimeline();
}

function renderTimeline() {
    timelineContainer.innerHTML = '';
    
    if (filteredReleaseNotes.length === 0) {
        timelineContainer.innerHTML = `
            <div class="empty-state">
                <svg viewBox="0 0 24 24" width="48" height="48" stroke="currentColor" stroke-width="1.5" fill="none" stroke-linecap="round" stroke-linejoin="round" style="color: var(--text-muted); margin-bottom: 12px;">
                    <circle cx="12" cy="12" r="10"></circle>
                    <line x1="8" y1="12" x2="16" y2="12"></line>
                </svg>
                <h3>No Release Notes Found</h3>
                <p>Try resetting filters or adjusting search terms.</p>
            </div>
        `;
        return;
    }

    filteredReleaseNotes.forEach(entry => {
        const groupDiv = document.createElement('div');
        groupDiv.className = 'timeline-group';
        
        // Node marker
        const node = document.createElement('div');
        node.className = 'timeline-node';
        node.innerHTML = `
            <svg viewBox="0 0 24 24" width="10" height="10" fill="var(--accent-blue)">
                <circle cx="12" cy="12" r="6"></circle>
            </svg>
        `;
        groupDiv.appendChild(node);

        // Date header
        const dateHeader = document.createElement('div');
        dateHeader.className = 'timeline-date';
        dateHeader.textContent = entry.date;
        groupDiv.appendChild(dateHeader);

        // Cards list
        const cardsContainer = document.createElement('div');
        cardsContainer.className = 'timeline-cards-container';

        entry.updates.forEach((update, idx) => {
            const updateId = `${entry.id}_${idx}`;
            const card = document.createElement('div');
            card.className = `update-card ${selectedUpdateId === updateId ? 'selected' : ''}`;
            card.setAttribute('data-id', updateId);
            card.setAttribute('data-type', update.type);
            
            // Header: Category and selection box
            const cardHeader = document.createElement('div');
            cardHeader.className = 'card-header';
            
            const badgeClass = ['Feature', 'Announcement', 'Issue'].includes(update.type) ? '' : 'card-badge-default';
            cardHeader.innerHTML = `
                <span class="card-badge ${badgeClass}">${update.type}</span>
                <div class="card-actions">
                    <div class="card-select-indicator">
                        <svg viewBox="0 0 24 24" width="12" height="12" stroke="currentColor" stroke-width="3" fill="none">
                            <polyline points="20 6 9 17 4 12"></polyline>
                        </svg>
                    </div>
                </div>
            `;
            card.appendChild(cardHeader);

            // Body: Content (rendered HTML from Google feed)
            const cardContent = document.createElement('div');
            cardContent.className = 'card-content';
            cardContent.innerHTML = update.content;
            card.appendChild(cardContent);
            
            // Action button: Quick Tweet
            const quickTweet = document.createElement('div');
            quickTweet.className = 'card-quick-tweet';
            quickTweet.innerHTML = `
                <svg viewBox="0 0 24 24" width="12" height="12">
                    <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"></path>
                </svg>
                <span>Share Update</span>
            `;
            // Quick tweet should select card and launch compose drawer
            quickTweet.addEventListener('click', (e) => {
                e.stopPropagation();
                selectUpdate(updateId, entry, update);
                expandDrawer();
            });
            card.appendChild(quickTweet);

            // Card body click handler
            card.addEventListener('click', () => {
                if (selectedUpdateId === updateId) {
                    deselectAllCards();
                    collapseDrawer();
                } else {
                    selectUpdate(updateId, entry, update);
                    expandDrawer();
                }
            });

            cardsContainer.appendChild(card);
        });

        groupDiv.appendChild(cardsContainer);
        timelineContainer.appendChild(groupDiv);
    });
}

// -------------------------------------------------------------------------- //
// SELECTION & DRAWER OPERATIONS                                              //
// -------------------------------------------------------------------------- //
function selectUpdate(updateId, entry, update) {
    selectedUpdateId = updateId;
    
    // Highlight active card
    document.querySelectorAll('.update-card').forEach(card => {
        if (card.getAttribute('data-id') === updateId) {
            card.classList.add('selected');
        } else {
            card.classList.remove('selected');
        }
    });

    // Populate drawer values
    regenerateTweet(entry, update);
}

function deselectAllCards() {
    selectedUpdateId = null;
    document.querySelectorAll('.update-card').forEach(card => {
        card.classList.remove('selected');
    });
    tweetTextarea.value = '';
    updateCharCounter();
    btnShareTweet.classList.add('disabled');
    btnShareTweet.removeAttribute('href');
}

function getSelectedUpdateDetails() {
    if (!selectedUpdateId) return null;
    
    // Find matching entry and update
    for (let entry of allReleaseNotes) {
        for (let idx = 0; idx < entry.updates.length; idx++) {
            if (`${entry.id}_${idx}` === selectedUpdateId) {
                return {
                    entry,
                    update: entry.updates[idx]
                };
            }
        }
    }
    return null;
}

function regenerateTweet(customEntry = null, customUpdate = null) {
    let entry = customEntry;
    let update = customUpdate;
    
    if (!entry || !update) {
        const details = getSelectedUpdateDetails();
        if (!details) return;
        entry = details.entry;
        update = details.update;
    }

    const date = entry.date;
    const type = update.type;
    const rawText = stripHtml(update.content);
    const link = entry.link || 'https://docs.cloud.google.com/bigquery/docs/release-notes';

    // Get formatting style
    let activeStyle = 'standard';
    styleRadios.forEach(radio => {
        if (radio.checked) activeStyle = radio.value;
    });

    // Get active hashtags
    const hashtags = [];
    hashtagBtns.forEach(btn => {
        if (btn.classList.contains('active')) {
            hashtags.push(btn.getAttribute('data-hashtag'));
        }
    });
    const hashtagsString = hashtags.join(' ');

    // Calculate maximum summary length
    // Twitter max = 280.
    // Let's deduce lengths of title templates, link (23 chars), hashtags, and spacing.
    const urlLength = 23;
    const hashtagLength = hashtagsString ? hashtagsString.length + 2 : 0; // +2 for newlines
    
    let draftText = '';
    
    if (activeStyle === 'standard') {
        const prefix = `BigQuery ${type} Update (${date}):\n\n`;
        const suffix = `\n\n${hashtagsString}\n${link}`.trim();
        
        // Calculate max description length
        // total = prefix + desc + suffix
        // text length = prefix.length + desc.length + spacing + hashtags.length + 23
        const maxDescLength = 280 - (prefix.length + (hashtagsString ? hashtagsString.length + 2 : 0) + urlLength + 2); // 2 for padding
        const summary = truncateString(rawText, maxDescLength);
        
        draftText = `${prefix}${summary}${hashtagsString ? '\n\n' + hashtagsString : ''}\n\n${link}`;
        
    } else if (activeStyle === 'bullet') {
        const prefix = `BigQuery ${type} • ${date}\n\n`;
        const suffix = `\n\n${link}`;
        
        const maxDescLength = 280 - (prefix.length + urlLength + 2);
        const summary = truncateString(rawText, maxDescLength);
        
        draftText = `${prefix}${summary}\n\n${link}`;
        
    } else if (activeStyle === 'excited') {
        const prefix = `🔥 New BigQuery ${type} (${date})!\n\n⚡ `;
        const suffix = `\n\nCheck details here:\n${hashtagsString ? hashtagsString + ' ' : ''}${link}`;
        
        // Note: url counts as 23, spaces around url count as standard
        const suffixEstimate = 22 + (hashtagsString ? hashtagsString.length + 1 : 0) + urlLength;
        const maxDescLength = 280 - (prefix.length + suffixEstimate + 2);
        const summary = truncateString(rawText, maxDescLength);
        
        draftText = `${prefix}${summary}${suffix}`;
    }

    tweetTextarea.value = draftText;
    updateCharCounter();
    updateTweetShareLink();
}

function updateCharCounter() {
    const text = tweetTextarea.value;
    const length = getTwitterLength(text);
    
    charCounter.textContent = `${length} / 280`;
    
    if (length > 280) {
        charCounter.style.color = 'var(--accent-red)';
        charWarning.classList.remove('hidden');
        btnShareTweet.classList.add('disabled');
    } else {
        charCounter.style.color = 'var(--text-muted)';
        charWarning.classList.add('hidden');
        if (selectedUpdateId) {
            btnShareTweet.classList.remove('disabled');
        }
    }
}

function updateTweetShareLink() {
    if (!selectedUpdateId) return;
    
    const text = tweetTextarea.value;
    // Create Twitter share URL using Web Intent
    const shareUrl = `https://x.com/intent/tweet?text=${encodeURIComponent(text)}`;
    btnShareTweet.setAttribute('href', shareUrl);
}

// -------------------------------------------------------------------------- //
// HELPER FUNCTIONS                                                           //
// -------------------------------------------------------------------------- //
function getTwitterLength(text) {
    // Twitter counts any URL (http/https) as exactly 23 characters
    const urlRegex = /https?:\/\/[^\s]+/g;
    let length = text.length;
    const matches = text.match(urlRegex);
    if (matches) {
        for (let match of matches) {
            length = length - match.length + 23;
        }
    }
    return length;
}

function truncateString(str, num) {
    if (str.length <= num) {
        return str;
    }
    return str.slice(0, num - 3) + '...';
}

function stripHtml(html) {
    let tmp = document.createElement("DIV");
    tmp.innerHTML = html;
    
    // Convert multiple spaces or newlines to single ones for nice tweeting
    let text = tmp.textContent || tmp.innerText || "";
    return text.replace(/\s+/g, ' ').trim();
}

function expandDrawer() {
    tweetDrawer.classList.remove('collapsed');
}

function collapseDrawer() {
    tweetDrawer.classList.add('collapsed');
}

function toggleDrawer() {
    tweetDrawer.classList.toggle('collapsed');
}

function showLoading(show) {
    if (show) {
        loadingState.classList.remove('hidden');
        timelineContainer.classList.add('hidden');
        refreshIcon.classList.add('hidden');
        refreshSpinner.classList.add('spinning');
        refreshBtn.disabled = true;
    } else {
        loadingState.classList.add('hidden');
        timelineContainer.classList.remove('hidden');
        refreshIcon.classList.remove('hidden');
        refreshSpinner.classList.remove('spinning');
        refreshBtn.disabled = false;
    }
}

function showError(show) {
    if (show) {
        errorState.classList.remove('hidden');
        timelineContainer.classList.add('hidden');
        loadingState.classList.add('hidden');
    } else {
        errorState.classList.add('hidden');
    }
}
