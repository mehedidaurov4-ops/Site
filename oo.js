// Альтернатива: показываем/скрываем товары
function showPageStatic(page) {
  const allProducts = document.querySelectorAll('.product-card');
  const startIndex = (page - 1) * 12;
  const endIndex = startIndex + 12;
  
  // Скрываем все
  allProducts.forEach(product => {
    product.style.display = 'none';
  });
  
  // Показываем нужные
  for (let i = startIndex; i < endIndex && i < allProducts.length; i++) {
    allProducts[i].style.display = 'block';
  }
}