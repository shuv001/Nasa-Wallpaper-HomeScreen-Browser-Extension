const NASA_API_BASE = "https://images-api.nasa.gov/search?media_type=image&q=";
// The NASA_ASSET_BASE and related high-res fetching logic are removed as per your request to simplify.
// const NASA_ASSET_BASE = "https://images-api.nasa.gov/asset/";

const FAVICON_SERVICE_BASE = "https://s2.googleusercontent.com/s2/favicons?domain="; // Google Favicon Service

const DEFAULT_WALLPAPER_SEARCH_TERM = "deep space";
const LAST_IMAGE_KEY = "lastImage";
const LAST_WALLPAPER_SEARCH_KEY = "lastWallpaperSearchTerm";
const CUSTOM_SHORTCUTS_KEY = "customShortcuts";

// --- DOM Element References ---
// Wallpaper controls
const wallpaperSearchInput = document.getElementById("wallpaperSearchInput");
const wallpaperSearchBtn = document.getElementById("wallpaperSearchBtn");
const nextWallpaperBtn = document.getElementById("nextWallpaperBtn");

// Google search bar
const googleSearchBar = document.getElementById("googleSearchBar");

// Shortcut elements
const shortcutsContainer = document.getElementById("shortcuts-container");
const addShortcutBtn = document.getElementById("addShortcutBtn");
const clearShortcutsBtn = document.getElementById("clearShortcutsBtn");

// Shortcut Modal elements
const shortcutModal = document.getElementById("shortcutModal");
const closeModalBtn = document.querySelector(".close-button");
const modalTitle = document.getElementById("modalTitle");
const shortcutNameInput = document.getElementById("shortcutName");
const shortcutUrlInput = document.getElementById("shortcutUrl");
const shortcutIndexInput = document.getElementById("shortcutIndex"); // Hidden input for edit index
const saveShortcutBtn = document.getElementById("saveShortcutBtn");

// --- Global State Variables ---
let currentWallpaperSearchTerm = DEFAULT_WALLPAPER_SEARCH_TERM;
let customShortcuts = []; // Array to store user-defined shortcuts

// --- NASA Image Fetching Functions (Simplified for any image to load) ---

async function getRandomWallpaperUrl(searchTerm, callback) {
  const apiURL = `${NASA_API_BASE}${encodeURIComponent(searchTerm)}`;
  try {
    const response = await fetch(apiURL);
    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }
    const data = await response.json();

    const items = data.collection.items;
    if (items.length > 0) {
      // Filter for items that actually have image links and are of 'image' render type
      const imageItems = items.filter(item => 
        item.links && item.links.length > 0 && item.links[0].href && item.links[0].render === 'image'
      );

      if (imageItems.length > 0) {
        const randomItem = imageItems[Math.floor(Math.random() * imageItems.length)];
        const imageUrl = randomItem.links[0].href; // Get the direct image URL

        if (imageUrl) {
          console.log("Attempting to set background with URL:", imageUrl); // Debugging line
          callback(imageUrl);
          localStorage.setItem(LAST_WALLPAPER_SEARCH_KEY, searchTerm);
          currentWallpaperSearchTerm = searchTerm;
        } else {
          console.warn("No direct image URL found for random item. Falling back to default search term.");
          // If no direct image URL from this item, try the default search term
          if (searchTerm !== DEFAULT_WALLPAPER_SEARCH_TERM) {
            getRandomWallpaperUrl(DEFAULT_WALLPAPER_SEARCH_TERM, callback);
          } else {
            console.error("No image URLs available even with default term. Setting black background.");
            document.body.style.backgroundImage = "none";
            document.body.style.backgroundColor = "black";
          }
        }
      } else {
        console.warn("No suitable image items (with direct links) found for wallpaper search term:", searchTerm, ". Falling back to default.");
        if (searchTerm !== DEFAULT_WALLPAPER_SEARCH_TERM) {
          getRandomWallpaperUrl(DEFAULT_WALLPAPER_SEARCH_TERM, callback);
        } else {
          console.error("Could not find any suitable wallpaper images even with the default search term. Setting black background.");
          document.body.style.backgroundImage = "none";
          document.body.style.backgroundColor = "black";
        }
      }
    } else {
      console.warn("No items found for the given wallpaper search term:", searchTerm, ". Falling back to default.");
      if (searchTerm !== DEFAULT_WALLPAPER_SEARCH_TERM) {
        getRandomWallpaperUrl(DEFAULT_WALLPAPER_SEARCH_TERM, callback);
      } else {
        console.error("Could not find any wallpaper images even with the default search term. Setting black background.");
        document.body.style.backgroundImage = "none";
        document.body.style.backgroundColor = "black";
      }
    }
  } catch (error) {
    console.error("Error fetching NASA wallpaper image:", error);
    // If initial fetch fails, try default term, then black background
    if (searchTerm !== DEFAULT_WALLPAPER_SEARCH_TERM) {
      getRandomWallpaperUrl(DEFAULT_WALLPAPER_SEARCH_TERM, callback);
    } else {
      document.body.style.backgroundImage = "none";
      document.body.style.backgroundColor = "black";
    }
  }
}

function setBackground(url) {
  document.body.style.backgroundImage = `url(${url})`;
  localStorage.setItem(LAST_IMAGE_KEY, url);
}

// --- Shortcut Management Functions ---

function loadShortcuts() {
  const storedShortcuts = localStorage.getItem(CUSTOM_SHORTCUTS_KEY);
  customShortcuts = storedShortcuts ? JSON.parse(storedShortcuts) : [];
  renderShortcuts();
}

function saveShortcuts() {
  localStorage.setItem(CUSTOM_SHORTCUTS_KEY, JSON.stringify(customShortcuts));
}

// Helper function to safely get a domain from a URL for favicon fetching
function getDomainFromUrl(url) {
  try {
    const parsedUrl = new URL(url);
    return parsedUrl.hostname;
  } catch (e) {
    console.error("Invalid URL for favicon:", url, e);
    return null;
  }
}

function renderShortcuts() {
  shortcutsContainer.innerHTML = ''; // Clear existing shortcuts

  if (customShortcuts.length === 0) {
    shortcutsContainer.innerHTML = '<p class="no-shortcuts">No shortcuts added yet. Click "Add Shortcut" to begin!</p>';
    return;
  }

  customShortcuts.forEach((shortcut, index) => {
    const shortcutElement = document.createElement('a');
    shortcutElement.href = shortcut.url;
    shortcutElement.target = '_blank'; // Opens in a new tab
    shortcutElement.classList.add('shortcut');
    shortcutElement.dataset.index = index; // Store index for editing

    const img = document.createElement('img');
    // Use the fetched favicon URL or fallback to 'default_icon.png'
    img.src = shortcut.icon || 'default_icon.png';
    img.alt = shortcut.name;
    // Add an error handler for the image in case favicon fails to load
    img.onerror = () => {
        img.src = 'default_icon.png'; // Fallback to local default icon
        img.alt = 'Default icon';
    };

    const span = document.createElement('span');
    span.textContent = shortcut.name;

    shortcutElement.appendChild(img);
    shortcutElement.appendChild(span);

    // Edit button
    const editBtn = document.createElement('button');
    editBtn.textContent = '#'; // Pencil emoji for edit
    editBtn.classList.add('edit-shortcut-btn');
    editBtn.addEventListener('click', (e) => {
        e.preventDefault(); // Prevent navigating to the shortcut URL
        e.stopPropagation(); // Stop event from bubbling to the shortcut link
        openEditShortcutModal(index);
    });
    shortcutElement.appendChild(editBtn);

    // Delete button
    const deleteBtn = document.createElement('button');
    deleteBtn.textContent = 'x'; // 'x' for delete
    deleteBtn.classList.add('delete-shortcut-btn');
    deleteBtn.addEventListener('click', (e) => {
        e.preventDefault(); // Prevent navigating
        e.stopPropagation(); // Stop event from bubbling to the shortcut link
        deleteShortcut(index);
    });
    shortcutElement.appendChild(deleteBtn);

    shortcutsContainer.appendChild(shortcutElement);
  });
}

async function addOrUpdateShortcut(name, url, index = -1) {
  // Basic URL validation and normalization (add https:// if missing)
  if (!url.startsWith('http://') && !url.startsWith('https://')) {
    url = 'https://' + url;
  }

  const domain = getDomainFromUrl(url);
  let iconUrl = 'default_icon.png'; // Default if favicon fetch fails or domain is invalid

  if (domain) {
    // Construct the favicon URL using Google's service
    const faviconCandidate = `${FAVICON_SERVICE_BASE}${domain}`;
    // We don't fetch the favicon directly here with fetch(), as the browser might block it
    // Instead, we just assign the URL to the <img> src and rely on the onerror handler
    // for graceful fallback if the favicon service fails or doesn't have an icon.
    iconUrl = faviconCandidate;
  }

  if (index === -1) {
    // Add new shortcut
    customShortcuts.push({ name, url, icon: iconUrl });
  } else {
    // Update existing shortcut
    customShortcuts[index] = { name, url, icon: iconUrl };
  }
  saveShortcuts(); // Save changes to localStorage
  renderShortcuts(); // Re-render to reflect changes on the page
}

function deleteShortcut(index) {
  if (confirm("Are you sure you want to delete this shortcut?")) {
    customShortcuts.splice(index, 1); // Remove item at index
    saveShortcuts(); // Save the updated array to localStorage
    renderShortcuts(); // Update the display
  }
}

function openAddShortcutModal() {
    modalTitle.textContent = "Add New Shortcut";
    shortcutNameInput.value = ''; // Clear fields
    shortcutUrlInput.value = '';
    shortcutIndexInput.value = ''; // Clear hidden index for new additions
    shortcutModal.style.display = "flex"; // Show the modal
}

function openEditShortcutModal(index) {
    modalTitle.textContent = "Edit Shortcut";
    const shortcutToEdit = customShortcuts[index];
    shortcutNameInput.value = shortcutToEdit.name;
    shortcutUrlInput.value = shortcutToEdit.url;
    shortcutIndexInput.value = index; // Store the index of the shortcut being edited
    shortcutModal.style.display = "flex";
}


// --- Event Listeners ---

wallpaperSearchBtn.addEventListener("click", () => {
  let searchTerm = wallpaperSearchInput.value.trim();
  // If search input is empty, use the last used term or default
  if (searchTerm === "") {
    searchTerm = localStorage.getItem(LAST_WALLPAPER_SEARCH_KEY) || DEFAULT_WALLPAPER_SEARCH_TERM;
    wallpaperSearchInput.value = searchTerm; // Update input field with the term being used
  }
  getRandomWallpaperUrl(searchTerm, setBackground);
});

nextWallpaperBtn.addEventListener("click", () => {
    // Use the current value in the search input, or the last searched term, or default
    let searchTermToUse = wallpaperSearchInput.value.trim();
    if (searchTermToUse === "") {
        searchTermToUse = localStorage.getItem(LAST_WALLPAPER_SEARCH_KEY) || DEFAULT_WALLPAPER_SEARCH_TERM;
    }
    getRandomWallpaperUrl(searchTermToUse, setBackground);
});

googleSearchBar.addEventListener("keypress", (event) => {
  if (event.key === "Enter") {
    const query = googleSearchBar.value.trim();
    if (query) {
      // Simple heuristic: if query contains a dot and no spaces, try to navigate as URL
      if (query.includes('.') && !query.includes(' ')) {
        // Prepend https:// if protocol is missing
        window.location.href = (query.startsWith('http://') || query.startsWith('https://')) ? query : `https://${query}`;
      } else {
        // Otherwise, perform a Google search
        window.location.href = `https://www.google.com/search?q=${encodeURIComponent(query)}`;
      }
    }
  }
});

// Shortcut Modal event listeners
addShortcutBtn.addEventListener("click", openAddShortcutModal);

closeModalBtn.addEventListener("click", () => {
  shortcutModal.style.display = "none"; // Hide the modal
});

saveShortcutBtn.addEventListener("click", () => {
  const name = shortcutNameInput.value.trim();
  const url = shortcutUrlInput.value.trim();
  const index = shortcutIndexInput.value; // Get the stored index (empty string for new, number for edit)

  if (name && url) {
    if (index === '') { // If index is empty, it's a new shortcut
        addOrUpdateShortcut(name, url);
    } else { // Otherwise, it's an existing shortcut to update
        addOrUpdateShortcut(name, url, parseInt(index));
    }
    shortcutModal.style.display = "none"; // Hide modal after saving
  } else {
    alert("Please enter both a name and a URL for the shortcut.");
  }
});

// Close modal if clicked outside modal content
window.addEventListener("click", (event) => {
  if (event.target === shortcutModal) {
    shortcutModal.style.display = "none";
  }
});

clearShortcutsBtn.addEventListener("click", () => {
    if (confirm("Are you sure you want to clear ALL custom shortcuts? This cannot be undone.")) {
        customShortcuts = []; // Empty the array
        saveShortcuts(); // Save the empty array to localStorage
        renderShortcuts(); // Update the display
    }
});


// --- Initial Load Logic ---

window.onload = () => {
  // 1. Load Wallpaper
  const cachedImage = localStorage.getItem(LAST_IMAGE_KEY);
  const lastWallpaperSearchTerm = localStorage.getItem(LAST_WALLPAPER_SEARCH_KEY);

  // Set initial search input value
  if (lastWallpaperSearchTerm) {
    currentWallpaperSearchTerm = lastWallpaperSearchTerm;
    wallpaperSearchInput.value = lastWallpaperSearchTerm;
  } else {
    wallpaperSearchInput.value = DEFAULT_WALLPAPER_SEARCH_TERM;
  }

  // Load cached image or fetch a new one
  if (cachedImage) {
    setBackground(cachedImage);
  } else {
    getRandomWallpaperUrl(currentWallpaperSearchTerm, setBackground);
  }

  // 2. Load and Render Shortcuts
  loadShortcuts();
};
