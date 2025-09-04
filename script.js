// --- CONFIGURACIÓN ---
const API_KEY = 'AIzaSyChOD1dJyvJX7x5dxIm-VpySFFkTNRzvQA';
const SPREADSHEET_ID = '10CWJ2IW4lo08WeGUAeFIJtu07nVbjc4WsR0X2JiP5kY';
const RANGE = 'A:B';

let products = [];
let order = [];

document.addEventListener('DOMContentLoaded', () => {
    fetchProducts();
    document.getElementById('order-search').addEventListener('input', showSearchResults);
    document.getElementById('deposit').addEventListener('input', updateTotals);
});

function fetchProducts() {
    const url = `https://sheets.googleapis.com/v4/spreadsheets/${SPREADSHEET_ID}/values/${RANGE}?key=${API_KEY}`;
    fetch(url)
        .then(res => res.json())
        .then(data => {
            const productData = data.values.slice(1);
            products = productData.map(r => ({name: r[0], price: parseFloat(r[1])}));
            renderProductList();
        })
        .catch(err => console.error('Error al cargar productos:', err));
}

function renderProductList() {
    const listBody = document.getElementById('products-list-body');
    listBody.innerHTML = '';
    products.forEach(p => {
        const row = document.createElement('tr');
        row.innerHTML = `<td>${p.name}</td><td>$${p.price.toFixed(2)}</td>`;
        listBody.appendChild(row);
    });
}

function showSearchResults() {
    const query = document.getElementById('order-search').value.toLowerCase();
    const resultsContainer = document.getElementById('search-results');
    resultsContainer.innerHTML = '';
    if(query.length<2) return;

    products.filter(p=>p.name.toLowerCase().includes(query))
    .forEach(p=>{
        const item = document.createElement('div');
        item.className='search-item';
        item.textContent=`${p.name} - $${p.price.toFixed(2)}`;
        item.onclick=()=>addProductToOrder(p);
        resultsContainer.appendChild(item);
    });
}

function addProductToOrder(product) {
    document.getElementById('order-search').value='';
    document.getElementById('search-results').innerHTML='';
    const existing = order.find(o=>o.name===product.name);
    if(existing) existing.quantity++;
    else order.push({...product, quantity:1});
    renderOrder();
}

function renderOrder() {
    const orderBody = document.getElementById('order-body');
    orderBody.innerHTML='';
    order.forEach((item,index)=>{
        const row = document.createElement('tr');
        const total = item.quantity*item.price;
        row.innerHTML = `
            <td><input type="number" min="1" value="${item.quantity}" onchange="updateQuantity(${index}, this.value)"></td>
            <td>${item.name}</td>
            <td>$${item.price.toFixed(2)}</td>
            <td>$${total.toFixed(2)}</td>
            <td><button class="remove-btn" onclick="removeProductFromOrder(${index})">X</button></td>
        `;
        orderBody.appendChild(row);
    });
    updateTotals();
}

function updateQuantity(index, newQuantity) {
    const qty = parseInt(newQuantity);
    if(qty>0) { order[index].quantity=qty; renderOrder(); }
}

function removeProductFromOrder(index) { order.splice(index,1); renderOrder(); }

function updateTotals() {
    const subtotal = order.reduce((s,i)=>s+i.quantity*i.price,0);
    const deposit = parseFloat(document.getElementById('deposit').value)||0;
    const totalDue = subtotal-deposit;
    document.getElementById('subtotal').textContent=`$${subtotal.toFixed(2)}`;
    document.getElementById('total-due').textContent=`$${totalDue.toFixed(2)}`;
}

function filterProductList() {
    const query = document.getElementById('productSearchList').value.toLowerCase();
    const rows = document.getElementById('products-list-body').getElementsByTagName('tr');
    for(let i=0;i<rows.length;i++){
        const nameCell=rows[i].getElementsByTagName('td')[0];
        rows[i].style.display = nameCell.textContent.toLowerCase().includes(query)?'':'none';
    }
}

// Función para descargar la orden en archivo de texto
function downloadOrder() {
    const date = document.getElementById('order-date').value;
    const name = document.getElementById('client-name').value;
    const phone = document.getElementById('client-phone').value;
    const address = document.getElementById('client-address').value;
    const deposit = document.getElementById('deposit').value||0;
    const subtotal = order.reduce((s,i)=>s+i.quantity*i.price,0);
    const totalDue = subtotal-deposit;

    let text = `AberturasJD\nDirección: martiinto 2193 (Wilde)\nTel: 1123427479\n\n`;
    text += `Fecha: ${date}\nCliente: ${name}\nTel: ${phone}\nDirección: ${address}\n\n`;
    text += `ORDEN DE COMPRA:\n\n`;
    order.forEach(i=>text+=`${i.quantity} x ${i.name} - $${i.price.toFixed(2)} = $${(i.price*i.quantity).toFixed(2)}\n`);
    text += `\nSubtotal: $${subtotal.toFixed(2)}\nSeña: $${deposit}\nTotal a abonar: $${totalDue.toFixed(2)}\n`;

    const blob = new Blob([text], {type:'text/plain'});
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href=url;
    a.download=`Orden_${name}_${date}.txt`;
    a.click();
    URL.revokeObjectURL(url);
}
