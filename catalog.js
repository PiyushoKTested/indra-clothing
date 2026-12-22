window.CATEGORIES = ['Hoodies', 'Sweatshirts', 'Sweaters', 'Jackets', 'T-shirts', 'Dry Fit', 'Shirts', 'Jeans', 'Pants', 'Lowers'];
window.SUBCATEGORIES = { "T-shirts": ["Full sleeve","Half sleeve","Polo","Henley","Oversize","Waffle"], "Shirts": ["Full sleeve","Half sleeve"], "Pants": ["Formal","Japanese","Korean"], "Jeans": ["Straight","Bootcut","Baggy"] };
window.price = p => p.price == null ? "Price on request" : "₹" + p.price.toLocaleString("en-IN");
