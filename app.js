// ================= SETTINGS =================
let warningDays = parseInt(localStorage.getItem("warningDays")) || 3;

// ================= DATA =================
let items = JSON.parse(localStorage.getItem("items")) || [];
let currentCategory = "All";

// ================= DATE HELPER =================
function normalizeDate(d){
    const x = new Date(d + "T00:00:00");
    x.setHours(0,0,0,0);
    return x;
}

// ================= NAV =================
function showScreen(id){
    document.querySelectorAll(".screen").forEach(s => s.classList.remove("active"));
    document.getElementById(id).classList.add("active");
}

// ================= POPUP =================
function openAddForm(){
    document.getElementById("popupForm").style.display = "flex";
}
function closeAddForm(){
    document.getElementById("popupForm").style.display = "none";
}

// ================= ADD ITEM =================
function submitPopupItem(){
    const name = document.getElementById("name").value.trim();
    const qty = document.getElementById("qty").value;
    const main = document.getElementById("mainCat").value;
    const sub = document.getElementById("subCat").value;
    const date = document.getElementById("date").value;

    if(!name || !qty || !date){
        alert("Fill all fields");
        return;
    }

    // Add item
    items.push({ name, qty, main, sub, date });
    localStorage.setItem("items", JSON.stringify(items));

    // Close popup
    closeAddForm();

    // Clear inputs
    document.getElementById("name").value = "";
    document.getElementById("qty").value = "";
    document.getElementById("date").value = "";

    // Update UI
    updateUI();
}

document.getElementById("submitPopup").addEventListener("click", submitPopupItem);

// ================= DELETE =================
function deleteItem(index){
    if(!confirm("Delete item?")) return;
    items.splice(index,1);
    localStorage.setItem("items", JSON.stringify(items));
    updateUI();
}

// ================= FILTER =================
function filterCategory(cat){
    currentCategory = cat;
    updateUI();
}

// ================= UPDATE UI =================
function updateUI(){
    const list = document.getElementById("list");
    const filters = document.getElementById("filters");
    const alertList = document.getElementById("alertList");
    const search = document.getElementById("search").value.toLowerCase();

    // Reset
    list.innerHTML = "";
    filters.innerHTML = "";
    alertList.innerHTML = "";

    // Counts
    let total=0, expired=0, soon=0, safe=0;
    let expiredItems=[], soonItems=[];
    const today = new Date();
    today.setHours(0,0,0,0);

    // ================= FILTER BUTTONS =================
    const cats = ["All", ...new Set(items.map(i => i.sub))];
    cats.forEach(c => {
        const btn = document.createElement("button");
        btn.textContent = c;
        btn.className = (c === currentCategory) ? "active" : "";
        btn.addEventListener("click", () => filterCategory(c));
        filters.appendChild(btn);
    });

    // ================= INVENTORY CARDS =================
    const filteredItems = items
        .filter(i => currentCategory === "All" || i.sub === currentCategory)
        .filter(i => i.name.toLowerCase().includes(search))
        .sort((a,b) => normalizeDate(a.date) - normalizeDate(b.date));

    if(filteredItems.length === 0){
        list.innerHTML = '<div class="empty">No items</div>';
    } else {
        list.style.display = "grid";
        list.style.gridTemplateColumns = "repeat(2,1fr)";
        list.style.gap = "16px";

        filteredItems.forEach(i => {
    const exp = normalizeDate(i.date);
    const diff = Math.floor((exp - today)/86400000);

    // Alert counts
    if(diff <= 0) expiredItems.push(i);
    else if(diff <= warningDays) soonItems.push(i);

    // Status
    let status="safe", label="Safe";
    if(diff <= 0){ status="expired"; label="Expired"; expired++; }
    else if(diff <= warningDays){ status="expiring"; label="Expiring Soon"; soon++; }
    else safe++;
    total++;

    // Card colors
    let bg="#ecfdf5", border="#22c55e";
    if(status=="expired"){ bg="#fef2f2"; border="#ef4444"; }
    if(status=="expiring"){ bg="#fffbeb"; border="#f59e0b"; }

    // CARD HTML
    const card = document.createElement("div");
    card.className = "inventory-card";
    card.style.background = bg;
    card.style.border = `1px solid ${border}`;
    
    card.innerHTML = `
        <b>${i.name}</b>
        <button class="delete-btn" onclick="deleteItem(${items.indexOf(i)})">🗑</button>
        Quantity: ${i.qty}<br>
        Category: ${i.sub}<br>
        <span style="padding:4px 10px;border-radius:8px;background:${border};color:white;font-size:12px;">
            ${label}
        </span><br>
        ${Math.abs(diff)} days ${diff<0?"ago":"left"}
    `;
    
    list.appendChild(card);
});
    }

    // ================= DASHBOARD =================
    document.getElementById("total").textContent = items.length;
    document.getElementById("expired").textContent = expiredItems.length;
    document.getElementById("soon").textContent = soonItems.length;
    document.getElementById("safe").textContent = items.length - expiredItems.length - soonItems.length;

    // ================= ALERT SUMMARY =================
    document.getElementById("alertExpiredCount").textContent = expiredItems.length;
    document.getElementById("alertSoonCount").textContent = soonItems.length;

    // ================= ALERT LIST =================
    if(expiredItems.length){
        alertList.innerHTML += `
            <div class="alert-group">
                <div class="alert-group-header">Expired Items (${expiredItems.length})</div>
                ${expiredItems.map(i => `
                    <div class="alert-item">
                        <div><b>${i.name}</b><br><small>Qty: ${i.qty} • ${i.sub}</small></div>
                        <div style="color:red">Expired</div>
                    </div>
                `).join("")}
            </div>
        `;
    }
    if(soonItems.length){
        alertList.innerHTML += `
            <div class="alert-group">
                <div class="alert-group-header">Expiring Soon (${soonItems.length})</div>
                ${soonItems.map(i => `
                    <div class="alert-item">
                        <div><b>${i.name}</b><br><small>Qty: ${i.qty} • ${i.sub}</small></div>
                        <div style="color:#f59e0b">Soon</div>
                    </div>
                `).join("")}
            </div>
        `;
    }
}

// ================= SEARCH =================
document.getElementById("search").addEventListener("input", updateUI);

// ================= SETTINGS =================
function saveWarningDays(){
    const days = document.getElementById("warnDays").value;
    warningDays = parseInt(days);
    localStorage.setItem("warningDays", days);
    updateUI();
    alert("Saved");
}

// ================= RESET =================
function resetData(){
    if(!confirm("Clear inventory?")) return;
    items = [];
    localStorage.removeItem("items");
    updateUI();
}

// ================= EXPORT =================
function exportData(){
    let csv="Name,Qty,Category,Date\n";
    items.forEach(i => csv += `${i.name},${i.qty},${i.sub},${i.date}\n`);
    const blob = new Blob([csv]);
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "backup.csv";
    a.click();
}

// ================= CATEGORY PRESETS =================
const CATEGORY_PRESETS = {
    food: {name:"Food / Ingredients", subs:["Meat","Beverages","Bakery","Frozen","Pantry","Dairy","Produce","Seafood","Other"]},
    medicine: {name:"Medicine", subs:["Tablet","Syrup","Injection","Other"]},
    cosmetics: {name:"Cosmetics", subs:["Skincare","Makeup","Other"]}
};
let selectedCategoryType = localStorage.getItem("categoryType")||"food";

function loadMainCategory(){
    const preset = CATEGORY_PRESETS[selectedCategoryType];
    document.getElementById("mainCat").innerHTML = `<option>${preset.name}</option>`;
}
function loadSubCategories(){
    const preset = CATEGORY_PRESETS[selectedCategoryType];
    document.getElementById("subCat").innerHTML = preset.subs.map(s=>`<option>${s}</option>`).join("");
}
function saveCategoryType(){
    selectedCategoryType = document.getElementById("categoryType").value;
    localStorage.setItem("categoryType", selectedCategoryType);
    loadMainCategory();
    loadSubCategories();
}

// ================= INIT =================
setTimeout(()=>{
    loadMainCategory();
    loadSubCategories();
    updateUI();
}, 200);