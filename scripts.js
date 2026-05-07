const API_BASE = "http://localhost:5189/api";

// Общая функция API-запроса
async function apiRequest(url, method="GET", body=null){
    const options = { method, headers: { "Content-Type": "application/json" } };
    if(body) options.body = JSON.stringify(body);
    const res = await fetch(url, options);
    if(!res.ok) throw new Error(`Ошибка ${res.status}`);
    if(res.status !== 204) return res.json();
}

// Создание строки таблицы
function createRow(data, type){
    const tr = document.createElement("tr");

    // для блюд или продуктов показываем фото
    if(type==="dishes"){
        const tdPhoto = document.createElement("td");
        if(data.photoId){
            // допустим, у тебя есть ссылка на фото вида `/api/photos/{id}`
            tdPhoto.innerHTML = `<img src="${API_BASE}/photos/${data.photoId}" alt="Фото" width="50">`;
        } else {
            tdPhoto.innerText = "-";
        }
        tr.appendChild(tdPhoto);
    }

    if(type==="products"){
        const tdPhotos = document.createElement("td");
        if(data.photos && data.photos.length){
            tdPhotos.innerHTML = data.photos.map(url=>`<img src="${url}" width="50">`).join(" ");
        } else {
            tdPhotos.innerText = "-";
        }
        tr.appendChild(tdPhotos);
    }

    // остальные поля, кроме composition/photos
    const keys = Object.keys(data).filter(k => 
        k!=='composition' && k!=='photos' && k!=='photoId'
    );
    keys.forEach(k=>{
        const td = document.createElement("td");
        td.innerText = data[k];
        tr.appendChild(td);
    });

    const actions = document.createElement("td");

    const editBtn = document.createElement("button");
    editBtn.innerText="Edit"; editBtn.className="edit";
    editBtn.onclick = ()=>openModal(type, data);

    const delBtn = document.createElement("button");
    delBtn.innerText="Delete"; delBtn.className="delete";
    delBtn.onclick = async ()=>{
        if(confirm("Удалить?")){
            await apiRequest(`${API_BASE}/${type}/${data.id}`, "DELETE");
            location.reload();
        }
    };

    actions.appendChild(editBtn);
    actions.appendChild(delBtn);
    tr.appendChild(actions);

    return tr;
}

// Открытие модального окна
function openModal(type, data=null){
    const modal = document.getElementById(`${type}Modal`);
    modal.classList.add("show");
    const form = modal.querySelector("form");

    if(data){
        // Заполняем форму для редактирования
        Object.keys(form.elements).forEach(key=>{
            if(data[key] !== undefined) form.elements[key].value = data[key];
        });

        form.onsubmit = async e=>{
            e.preventDefault();
            const body = getFormData(form, type, data);
            await apiRequest(`${API_BASE}/${type}/${data.id}`, "PUT", body);
            modal.classList.remove("show");
            location.reload();
        };
    } else {
        form.onsubmit = async e=>{
            e.preventDefault();
            const body = getFormData(form, type);
            await apiRequest(`${API_BASE}/${type}`, "POST", body);
            modal.classList.remove("show");
            location.reload();
        };
    }
}

// Закрытие модального окна
function closeModal(type){
    document.getElementById(`${type}Modal`).classList.remove("show");
}

// Получение данных формы и формирование корректного объекта
function getFormData(form, type, existing=null){
    const data = {};
    Array.from(form.elements).forEach(el=>{
        if(el.name){
            if(el.type==="number") data[el.name] = parseFloat(el.value);
            else data[el.name] = el.value;
        }
    });

    if(type==="dishes"){
        // Если нет composition, ставим заглушку с одним продуктом
        data.composition = existing?.composition || [
            {
                product: {
                    id: 1,
                    name: "Sample Product",
                    calories: 100,
                    proteins: 10,
                    fats: 5,
                    carbs: 20,
                    category: "Мясной",
                    cooking: "Готовый_к_употреблению",
                    flags: "None"
                },
                quantity: 1
            }
        ];
        if(!data.flags) data.flags = "None";
    }

    if(type==="products"){
        // Если нет photos, ставим пустой массив
        if(!data.photos) data.photos = [];
        if(!data.flags) data.flags = "None";
    }

    return data;
}