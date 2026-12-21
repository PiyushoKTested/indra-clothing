// Made by sync.py. Do not edit.
window.COVERS = {"Hoodies": "images/Hoodies/cover.jpg", "Sweaters": "images/Sweaters/cover.jpg", "Jackets": "images/Jackets/cover.jpg", "T-shirts": "images/T-shirts/cover.jpg", "Dry Fit": "images/Dry%20Fit/cover.jpg", "Lowers": "images/Lowers/cover.jpg"};
window.SUBCOVERS = {"Jeans": {"Baggy": "images/Jeans/Baggy/cover.jpg", "Bootcut": "images/Jeans/Bootcut/cover.jpg"}};
const REAL = [];
window.PRODUCTS = REAL.concat(window.PRODUCTS.filter(p => !REAL.some(r => r.category === p.category)));
