
const floodLayers = {};
const shelterLayers = {};
const reportLayers = {};
let nextFloodId = 0;
let nextShelterId = 0;
let nextReportId = 0;

// State variable for reporting mode
let isReportingMode = false;
let pendingReportData = null;


// Initialize Map

const map = L.map("map", {
    zoomControl: false // Disable default zoom control to position it nicely
}).setView([28.6139, 77.2090], 11);

// Add zoom control at top-right
L.control.zoom({
    position: 'topright'
}).addTo(map);


L.tileLayer(
    "https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png",
    {
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>',
        subdomains: 'abcd',
        maxZoom: 20
    }
).addTo(map);

const floodLayerGroup = L.layerGroup().addTo(map);
const shelterLayerGroup = L.layerGroup().addTo(map);
const reportsLayerGroup = L.layerGroup().addTo(map);

function createGlowingIcon(colorClass) {
    return L.divIcon({
        className: 'custom-glow-marker',
        html: `
            <div class="marker-pin-wrapper ${colorClass}">
                <div class="marker-pulse"></div>
                <div class="marker-core"></div>
            </div>
        `,
        iconSize: [24, 24],
        iconAnchor: [12, 12],
        popupAnchor: [0, -12]
    });
}

// ==========================================
fetch("data/floodzones.geojson")
    .then(response => response.json())
    .then(data => {
        const floodList = document.getElementById("flood-list");
        floodList.innerHTML = ""; // Clear placeholder

        const geojson = L.geoJSON(data, {
            style: {
                color: "#ef4444",
                fillColor: "#ef4444",
                fillOpacity: 0.35,
                weight: 1.5
            },
            onEachFeature: function (feature, layer) {
                const floodId = `flood-${nextFloodId++}`;
                floodLayers[floodId] = layer;

                // Bind popups with styled contents
                layer.bindPopup(`
                    <h3>${feature.properties.name}</h3>
                    <p><strong>Status:</strong> Active Flood Warning</p>
                    <p>High risk flood zone. Heavy water logging expected. Emergency services deployed.</p>
                `);

                // Create list item
                const listItem = document.createElement("div");
                listItem.className = "list-item";
                listItem.innerHTML = `
                    <div class="list-item-info">
                        <span class="list-item-title">
                            <span class="item-indicator indicator-red"></span>
                            ${feature.properties.name}
                        </span>
                        <span class="list-item-subtitle">High Risk Zone</span>
                    </div>
                    <div class="list-item-action">
                        <span style="font-size: 0.72rem; color: var(--color-cyan);">Locate</span>
                    </div>
                `;

                // Item Click: Zoom to flood zone
                listItem.addEventListener("click", () => {
                    map.fitBounds(layer.getBounds(), {
                        padding: [50, 50],
                        maxZoom: 14,
                        animate: true,
                        duration: 1
                    });
                    setTimeout(() => layer.openPopup(), 1000);
                });

                // Hover Effects
                listItem.addEventListener("mouseenter", () => {
                    layer.setStyle({
                        fillOpacity: 0.6,
                        weight: 3,
                        color: "#ff8a8a"
                    });
                });
                listItem.addEventListener("mouseleave", () => {
                    layer.setStyle({
                        fillOpacity: 0.35,
                        weight: 1.5,
                        color: "#ef4444"
                    });
                });

                floodList.appendChild(listItem);
                floodLayerGroup.addLayer(layer);
            }
        });

        // Set counter
        document.getElementById("count-floods").textContent = nextFloodId;

        // Auto center map on flood layers if they exist
        if (nextFloodId > 0) {
            map.fitBounds(geojson.getBounds(), { padding: [50, 50] });
        }

        console.log("Flood Zones Loaded:", nextFloodId);
    })
    .catch(error => {
        console.error("Flood Zone Error:", error);
        document.getElementById("flood-list").innerHTML = `<div class="list-empty text-red">Failed to load flood zones.</div>`;
    });

fetch("data/shelters.geojson")
    .then(response => response.json())
    .then(data => {
        const shelterList = document.getElementById("shelter-list");
        shelterList.innerHTML = ""; // Clear placeholder

        L.geoJSON(data, {
            pointToLayer: function (feature, latlng) {
                const marker = L.marker(latlng, {
                    icon: createGlowingIcon("marker-green")
                });
                
                const shelterId = `shelter-${nextShelterId++}`;
                shelterLayers[shelterId] = marker;

                // Bind popups
                marker.bindPopup(`
                    <h3>${feature.properties.name}</h3>
                    <p><strong>Type:</strong> Safe Emergency Shelter</p>
                    <p><strong>Capacity:</strong> Available | Supplies: Active</p>
                    <p>Providing food, clean water, medical aid, and power outlets.</p>
                `);

                // Create list item
                const listItem = document.createElement("div");
                listItem.className = "list-item";
                listItem.innerHTML = `
                    <div class="list-item-info">
                        <span class="list-item-title">
                            <span class="item-indicator indicator-green"></span>
                            ${feature.properties.name}
                        </span>
                        <span class="list-item-subtitle">Capacity Available</span>
                    </div>
                    <div class="list-item-action">
                        <span style="font-size: 0.72rem; color: var(--color-cyan);">View</span>
                    </div>
                `;

                // Item Click: fly to shelter
                listItem.addEventListener("click", () => {
                    map.flyTo(latlng, 14, {
                        animate: true,
                        duration: 1.2
                    });
                    setTimeout(() => marker.openPopup(), 1200);
                });

                // Hover Effects
                listItem.addEventListener("mouseenter", () => {
                    // Temporarily swap marker color/pulse scale
                    const element = marker.getElement();
                    if (element) {
                        element.querySelector(".marker-pulse").style.transform = "scale(2.0)";
                        element.querySelector(".marker-pulse").style.opacity = "0.7";
                    }
                });
                listItem.addEventListener("mouseleave", () => {
                    const element = marker.getElement();
                    if (element) {
                        element.querySelector(".marker-pulse").style.transform = "";
                        element.querySelector(".marker-pulse").style.opacity = "";
                    }
                });

                shelterList.appendChild(listItem);
                shelterLayerGroup.addLayer(marker);
                return marker;
            }
        });

        // Set counter
        document.getElementById("count-shelters").textContent = nextShelterId;
        console.log("Shelters Loaded:", nextShelterId);
    })
    .catch(error => {
        console.error("Shelter Error:", error);
        document.getElementById("shelter-list").innerHTML = `<div class="list-empty text-red">Failed to load shelters.</div>`;
    });

document.getElementById("toggle-flood").addEventListener("change", function (e) {
    if (e.target.checked) {
        map.addLayer(floodLayerGroup);
    } else {
        map.removeLayer(floodLayerGroup);
    }
});

document.getElementById("toggle-shelters").addEventListener("change", function (e) {
    if (e.target.checked) {
        map.addLayer(shelterLayerGroup);
    } else {
        map.removeLayer(shelterLayerGroup);
    }
});

document.getElementById("toggle-user-reports").addEventListener("change", function (e) {
    if (e.target.checked) {
        map.addLayer(reportsLayerGroup);
    } else {
        map.removeLayer(reportsLayerGroup);
    }
});

// ==========================================
// Incident Report Submission Flow
// ==========================================
const reportForm = document.getElementById("report-form");
const submitBtn = document.getElementById("btn-submit-report");

reportForm.addEventListener("submit", function (e) {
    e.preventDefault();

    const type = document.getElementById("report-type").value;
    const title = document.getElementById("report-title").value;

    pendingReportData = { type, title };
    isReportingMode = true;

    // Provide visual instruction feedback
    submitBtn.textContent = "Click Map Location...";
    submitBtn.style.background = "linear-gradient(135deg, #f59e0b, #d97706)";
    submitBtn.style.boxShadow = "0 4px 12px var(--color-amber-glow)";

    // Visual pointer guide on map wrapper
    document.getElementById("map").style.cursor = "crosshair";
});

// Map click handler
map.on("click", function (e) {
    // Update floating coordinate widget
    const lat = e.latlng.lat.toFixed(4);
    const lng = e.latlng.lng.toFixed(4);
    document.getElementById("map-view-coordinates").textContent = `Lat: ${lat}, Lng: ${lng}`;

    if (isReportingMode && pendingReportData) {
        createNewIncidentReport(e.latlng, pendingReportData.type, pendingReportData.title);
        
        // Reset state
        isReportingMode = false;
        pendingReportData = null;

        // Reset button style
        submitBtn.textContent = "Report Location";
        submitBtn.style.background = "";
        submitBtn.style.boxShadow = "";
        document.getElementById("map").style.cursor = "";
        reportForm.reset();
    }
});

function createNewIncidentReport(latlng, type, title) {
    const reportId = `report-${nextReportId++}`;
    
    // Choose marker style based on report type
    let markerColor = "marker-amber";
    let typeLabel = "Field Report";
    let iconClass = "indicator-amber";
    let popupTitle = "Alert Incident";

    switch(type) {
        case "flooding":
            markerColor = "marker-red";
            typeLabel = "Severe Flooding";
            iconClass = "indicator-red";
            popupTitle = "Severe Flooding Report";
            break;
        case "earthquake":
            markerColor = "marker-orange";
            typeLabel = "Earthquake / Tremor";
            iconClass = "indicator-orange";
            popupTitle = "Earthquake / Tremor Alert";
            break;
        case "roadblock":
            markerColor = "marker-amber";
            typeLabel = "Road Blocked";
            iconClass = "indicator-amber";
            popupTitle = "Road Blocked Alert";
            break;
        case "powerline":
            markerColor = "marker-amber";
            typeLabel = "Power Line Down";
            iconClass = "indicator-amber";
            popupTitle = "Downed Power Line Alert";
            break;
        case "shelter_request":
            markerColor = "marker-cyan";
            typeLabel = "Assistance Requested";
            iconClass = "indicator-cyan";
            popupTitle = "Shelter / Assistance Needed";
            break;
    }

    // Create marker
    const marker = L.marker(latlng, {
        icon: createGlowingIcon(markerColor)
    });

    marker.bindPopup(`
        <h3>${popupTitle}</h3>
        <p><strong>Description:</strong> ${title}</p>
        <p><strong>Coordinates:</strong> ${latlng.lat.toFixed(5)}, ${latlng.lng.toFixed(5)}</p>
        <p><strong>Status:</strong> Active Report (Verifying...)</p>
    `);

    reportLayers[reportId] = marker;
    reportsLayerGroup.addLayer(marker);

    // Update stats counter
    const activeIncidentsNum = Object.keys(reportLayers).length;
    document.getElementById("count-incidents").textContent = activeIncidentsNum;

    // Update sidebar incident list
    const incidentList = document.getElementById("incident-list");
    
    // If it is the first report, clear out the empty text placeholder
    const emptyMsg = incidentList.querySelector(".list-empty");
    if (emptyMsg) {
        incidentList.innerHTML = "";
    }

    const listItem = document.createElement("div");
    listItem.className = "list-item";
    listItem.innerHTML = `
        <div class="list-item-info">
            <span class="list-item-title">
                <span class="item-indicator ${iconClass}"></span>
                ${title}
            </span>
            <span class="list-item-subtitle">${typeLabel}</span>
        </div>
        <div class="list-item-action">
            <span style="font-size: 0.72rem; color: var(--color-cyan);">Inspect</span>
        </div>
    `;

    listItem.addEventListener("click", () => {
        map.flyTo(latlng, 15, {
            animate: true,
            duration: 1.2
        });
        setTimeout(() => marker.openPopup(), 1200);
    });

    // Hover effect
    listItem.addEventListener("mouseenter", () => {
        const element = marker.getElement();
        if (element) {
            element.querySelector(".marker-pulse").style.transform = "scale(2.2)";
            element.querySelector(".marker-pulse").style.opacity = "0.8";
        }
    });
    listItem.addEventListener("mouseleave", () => {
        const element = marker.getElement();
        if (element) {
            element.querySelector(".marker-pulse").style.transform = "";
            element.querySelector(".marker-pulse").style.opacity = "";
        }
    });

    incidentList.appendChild(listItem);
    
    // Automatically fly to new incident report
    map.flyTo(latlng, 14, {
        animate: true,
        duration: 1.2
    });
    setTimeout(() => marker.openPopup(), 1250);

}