// js/app.js
document.addEventListener('DOMContentLoaded', () => {
  const dropZone = document.getElementById('drop-zone');
  const fileInput = document.getElementById('file-input');
  const browseBtn = document.getElementById('browse-btn');
  const profileSection = document.getElementById('profile');

  // Prevent default drag behaviors
  ['dragenter', 'dragover', 'dragleave', 'drop'].forEach(eventName => {
    dropZone.addEventListener(eventName, preventDefaults, false);
    document.body.addEventListener(eventName, preventDefaults, false);
  });

  function preventDefaults(e) {
    e.preventDefault();
    e.stopPropagation();
  }

  // Highlight drop zone when item is dragged over it
  ['dragenter', 'dragover'].forEach(eventName => {
    dropZone.addEventListener(eventName, highlight, false);
  });

  ['dragleave', 'drop'].forEach(eventName => {
    dropZone.addEventListener(eventName, unhighlight, false);
  });

  function highlight(e) {
    dropZone.classList.add('drag-over');
  }

  function unhighlight(e) {
    dropZone.classList.remove('drag-over');
  }

  // Handle dropped files
  dropZone.addEventListener('drop', handleDrop, false);
  
  function handleDrop(e) {
    const dt = e.dataTransfer;
    const files = dt.files;
    handleFiles(files);
  }

  // Handle selected files
  browseBtn.addEventListener('click', () => {
    fileInput.click();
  });

  fileInput.addEventListener('change', function() {
    handleFiles(this.files);
  });

  function handleFiles(files) {
    if (files.length === 0) return;
    
    const validFiles = Array.from(files).filter(f => f.type === 'application/json' || f.name.endsWith('.json'));
    if (validFiles.length === 0) {
      alert('Please upload JSON files (e.g. profile-data.json)');
      return;
    }

    const dataArray = [];
    let processedCount = 0;

    validFiles.forEach(file => {
      const reader = new FileReader();
      reader.onload = (e) => {
        try {
          const data = JSON.parse(e.target.result);
          dataArray.push(data);
        } catch (err) {
          console.error("Error parsing JSON in file:", file.name, err);
        }
        
        processedCount++;
        if (processedCount === validFiles.length) {
          if (dataArray.length > 0) {
            processData(dataArray);
          } else {
            alert('No valid profile data found in uploaded files.');
          }
        }
      };
      reader.readAsText(file);
    });
  }

  function processData(dataArray) {
    // Hide dropzone, show profile
    dropZone.classList.add('hidden');
    profileSection.classList.add('active');
    
    // Quick prompt for username if not present, but use default
    // We can just use the first username found
    let username = dataArray.map(d => d.username).find(u => u) || 'vibe-coder';
    
    // Render the card
    // We pass the whole array, the analyzer will merge it
    CardRenderer.render(dataArray, username);
  }
});
