const API_BASE_URL = 'https://iit-playground.arondev.hu/api/JTUBQH/car'; 
function showError(message) {
    const toast = document.getElementById('error-toast');
    toast.textContent = message;
    toast.classList.remove('hidden');
    setTimeout(() => {
        toast.classList.add('hidden');
    }, 4000);
}

function validateCarData(carData) {
    if (!carData.brand || !carData.model) {
        throw new Error('A márka és a modell megadása kötelező!');
    }
    
    if (!carData.owner.includes(' ')) {
        throw new Error('A tulajdonos nevének legalább egy szóközt kell tartalmaznia (pl. Vezetéknév Keresztnév)!');
    }

    if (carData.electric && carData.fuelUse !== 0) {
        throw new Error('Elektromos autó esetén a fogyasztásnak (fuelUse) pontosan 0-nak kell lennie!');
    }
    
    if (!carData.electric && carData.fuelUse <= 0) {
         throw new Error('Nem elektromos autó esetén a fogyasztásnak nagyobbnak kell lennie 0-nál!');
    }

    if (!carData.dayOfCommission) {
        throw new Error('A forgalomba helyezés dátuma kötelező!');
    }
}

function navigateTo(view, id = null) {
    const url = new URL(window.location);
    url.searchParams.set('view', view);
    
    if (id) {
        url.searchParams.set('id', id);
    } else {
        url.searchParams.delete('id');
    }
    
    window.history.pushState({}, '', url);
    router();
}

async function router() {
    const urlParams = new URLSearchParams(window.location.search);
    const view = urlParams.get('view') || 'list';
    const id = urlParams.get('id');

    const contentDiv = document.getElementById('app-content');
    contentDiv.innerHTML = '<h2>Betöltés...</h2>';

    try {
        if (view === 'list') {
            await renderList(contentDiv);
        } else if (view === 'details' && id) {
            await renderDetails(contentDiv, id);
        } else if (view === 'form') {
            await renderForm(contentDiv, id);
        } else {
            navigateTo('list');
        }
    } catch (error) {
        showError("Váratlan hiba történt a felület betöltésekor.");
        console.error(error);
    }
}

window.addEventListener('popstate', router);


async function renderList(container) {
    try {
        const response = await fetch(API_BASE_URL);
        if (!response.ok) throw new Error('Szerverhiba az adatok lekérésekor!');
        const cars = await response.json();

        container.innerHTML = '<h2>Nyilvántartott autók</h2>';
        
        if (cars.length === 0) {
            container.innerHTML += '<p>Nincsenek még rögzített autók. Kattints az "Új autó hozzáadása" gombra!</p>';
            return;
        }

        const grid = document.createElement('div');
        grid.className = 'car-grid';

        cars.forEach(car => {
            const card = document.createElement('div');
            card.className = 'car-card';
            
            const title = document.createElement('h3');
            title.textContent = `${car.brand} ${car.model}`;
            
            const btn = document.createElement('button');
            btn.className = 'btn btn-primary';
            btn.textContent = 'Részletek';
            btn.onclick = () => navigateTo('details', car.id);

            card.appendChild(title);
            card.appendChild(btn);
            grid.appendChild(card);
        });

        container.appendChild(grid);
    } catch (error) {
        showError(error.message);
        container.innerHTML = '<p>Nem sikerült betölteni az adatokat.</p>';
    }
}

async function renderDetails(container, id) {
    try {
        const response = await fetch(`${API_BASE_URL}/${id}`);
        if (!response.ok) throw new Error('Hiba az autó betöltésekor!');
        const car = await response.json();

        container.innerHTML = '';
        const detailsDiv = document.createElement('div');
        detailsDiv.className = 'details-container';
        detailsDiv.innerHTML = `
            <h2>${car.brand} ${car.model}</h2>
            <p><strong>Tulajdonos:</strong> ${car.owner}</p>
            <p><strong>Forgalomba helyezés:</strong> ${car.dayOfCommission}</p>
            <p><strong>Fogyasztás:</strong> ${car.fuelUse} l/100km</p>
            <p><strong>Elektromos:</strong> ${car.electric ? 'Igen' : 'Nem'}</p>
            <br>
            <button class="btn btn-primary" onclick="navigateTo('form', '${car.id}')">Módosítás</button>
            <button class="btn btn-danger" onclick="deleteCar('${car.id}')">Törlés</button>
        `;
        container.appendChild(detailsDiv);
    } catch (error) {
        showError(error.message);
    }
}

async function renderForm(container, id = null) {
    let car = { 
        brand: '', 
        model: '', 
        fuelUse: 0, 
        owner: '', 
        dayOfCommission: '', 
        electric: false 
    };
    
    if (id) {
        try {
            const response = await fetch(`${API_BASE_URL}/${id}`);
            if (!response.ok) throw new Error('Hiba a betöltéskor!');
            car = await response.json();
        } catch (error) {
            showError(error.message);
            return;
        }
    }

    container.innerHTML = `
        <div class="details-container">
            <h2>${id ? 'Autó módosítása' : 'Új autó rögzítése'}</h2>
            <form id="car-form">
                <div class="form-group">
                    <label>Márka (pl. Toyota):</label>
                    <input type="text" id="brand" value="${car.brand}" required>
                </div>
                <div class="form-group">
                    <label>Modell (pl. Aygo):</label>
                    <input type="text" id="model" value="${car.model}" required>
                </div>
                <div class="form-group">
                    <label>Tulajdonos (Vezetéknév Keresztnév):</label>
                    <input type="text" id="owner" value="${car.owner}" required>
                </div>
                <div class="form-group">
                    <label>Forgalomba helyezés dátuma:</label>
                    <input type="date" id="dayOfCommission" value="${car.dayOfCommission}" required>
                </div>
                <div class="form-group">
                    <label>
                        <input type="checkbox" id="electric" ${car.electric ? 'checked' : ''}>
                        Elektromos autó
                    </label>
                </div>
                <div class="form-group">
                    <label>Fogyasztás (ha elektromos, 0 kell legyen):</label>
                    <input type="number" step="0.1" min="0" id="fuelUse" value="${car.fuelUse}" required>
                </div>
                
                <button type="submit" class="btn btn-primary">Mentés</button>
            </form>
        </div>
    `;

    document.getElementById('car-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        
        const formData = {
            brand: document.getElementById('brand').value.trim(),
            model: document.getElementById('model').value.trim(),
            owner: document.getElementById('owner').value.trim(),
            dayOfCommission: document.getElementById('dayOfCommission').value,
            electric: document.getElementById('electric').checked,
            fuelUse: parseFloat(document.getElementById('fuelUse').value)
        };

        try {
            validateCarData(formData); 

            const method = id ? 'PUT' : 'POST';
            const url = id ? `${API_BASE_URL}/${id}` : API_BASE_URL;

            const response = await fetch(url, {
                method: method,
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(formData)
            });

            if (!response.ok) {
                const errorData = await response.json().catch(() => ({}));
                throw new Error(errorData.message || 'Szerverhiba mentés közben! Ellenőrizd az adatokat!');
            }
            
            navigateTo('list');
        } catch (error) {
            showError(error.message);
        }
    });
}

async function deleteCar(id) {
    if (!confirm('Biztosan törölni szeretnéd ezt az autót?')) return;

    try {
        const response = await fetch(`${API_BASE_URL}/${id}`, {
            method: 'DELETE'
        });

        if (!response.ok) throw new Error('Nem sikerült törölni az autót!');
        
        navigateTo('list');
    } catch (error) {
        showError(error.message);
    }
}

document.addEventListener('DOMContentLoaded', router);