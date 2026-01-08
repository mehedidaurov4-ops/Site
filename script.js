// ================ CART MODULE ================
const Cart = (function() {
  // Конфигурация
  const CONFIG = {
    storageKey: 'spark_lux_cart',
    currency: '₽',
    taxRate: 0.20, // НДС 20%
    shippingFreeFrom: 5000 // Бесплатная доставка от суммы
  };

  // Состояние корзины
  let cart = [];
  
  // Инициализация
  function init() {
    console.log('Инициализация корзины...');
    loadCart();
    renderCart();
    setupEventListeners();
  }
  
  // Загрузка корзины из localStorage
  function loadCart() {
    const savedCart = localStorage.getItem(CONFIG.storageKey);
    if (savedCart) {
      try {
        cart = JSON.parse(savedCart);
        console.log('Корзина загружена:', cart);
      } catch (e) {
        console.error('Ошибка загрузки корзины:', e);
        cart = [];
      }
    }
  }
  
  // Сохранение корзины в localStorage
  function saveCart() {
    localStorage.setItem(CONFIG.storageKey, JSON.stringify(cart));
    console.log('Корзина сохранена:', cart);
  }
  
  // Добавление товара в корзину
  function addItem(product) {
    if (!product || !product.id) {
      console.error('Неверные данные товара');
      return false;
    }
    
    // Ищем товар в корзине
    const existingItemIndex = cart.findIndex(item => item.id === product.id);
    
    if (existingItemIndex !== -1) {
      // Увеличиваем количество
      cart[existingItemIndex].quantity += product.quantity || 1;
      
      // Проверяем лимит (если есть)
      if (cart[existingItemIndex].maxQuantity && 
          cart[existingItemIndex].quantity > cart[existingItemIndex].maxQuantity) {
        cart[existingItemIndex].quantity = cart[existingItemIndex].maxQuantity;
        showNotification('Достигнут максимальный лимит товара', 'warning');
      }
    } else {
      // Добавляем новый товар
      const cartItem = {
        ...product,
        quantity: product.quantity || 1,
        addedAt: new Date().toISOString(),
        maxQuantity: product.maxQuantity || 10
      };
      cart.push(cartItem);
    }
    
    saveCart();
    renderCart();
    showNotification(`"${product.name}" добавлен в корзину`, 'success');
    
    // Анимация иконки корзины
    animateCartIcon();
    
    return true;
  }
  
  // Удаление товара из корзины
  function removeItem(productId) {
    const itemIndex = cart.findIndex(item => item.id === productId);
    
    if (itemIndex !== -1) {
      const removedItem = cart.splice(itemIndex, 1)[0];
      saveCart();
      renderCart();
      showNotification(`"${removedItem.name}" удален из корзины`, 'info');
      return true;
    }
    
    return false;
  }
  
  // Обновление количества товара
  function updateQuantity(productId, newQuantity) {
    const itemIndex = cart.findIndex(item => item.id === productId);
    
    if (itemIndex !== -1) {
      const item = cart[itemIndex];
      
      // Проверяем минимальное количество
      if (newQuantity < 1) {
        removeItem(productId);
        return;
      }
      
      // Проверяем максимальное количество
      if (item.maxQuantity && newQuantity > item.maxQuantity) {
        showNotification(`Максимальное количество: ${item.maxQuantity}`, 'warning');
        newQuantity = item.maxQuantity;
      }
      
      cart[itemIndex].quantity = newQuantity;
      saveCart();
      renderCart();
    }
  }
  
  // Очистка всей корзины
  function clearCart() {
    if (cart.length === 0) return;
    
    if (confirm('Вы уверены, что хотите очистить корзину?')) {
      cart = [];
      saveCart();
      renderCart();
      showNotification('Корзина очищена', 'info');
    }
  }
  
  // Подсчет общего количества товаров
  function getTotalItems() {
    return cart.reduce((total, item) => total + item.quantity, 0);
  }
  
  // Подсчет общей суммы
  function getTotalPrice() {
    return cart.reduce((total, item) => {
      const price = parseFloat(item.price) || 0;
      return total + (price * (item.quantity || 1));
    }, 0);
  }
  
  // Подсчет суммы с НДС
  function getTotalWithTax() {
    const total = getTotalPrice();
    return total * (1 + CONFIG.taxRate);
  }
  
  // Проверка на бесплатную доставку
  function hasFreeShipping() {
    return getTotalPrice() >= CONFIG.shippingFreeFrom;
  }
  
  // Отрисовка корзины
  function renderCart() {
    updateCartIcon();
    renderCartPopup();
    updateCartPage(); // Если мы на странице корзины
  }
  
  // Обновление иконки корзины
  function updateCartIcon() {
    const cartCount = document.getElementById('cart-count');
    const totalItems = getTotalItems();
    
    if (cartCount) {
      cartCount.textContent = totalItems;
      
      // Анимация при изменении
      if (totalItems > 0) {
        cartCount.style.display = 'flex';
      } else {
        cartCount.style.display = 'none';
      }
    }
  }
  
  // Отрисовка всплывающей корзины
  function renderCartPopup() {
    const cartItemsList = document.getElementById('cart-items-list');
    const cartEmpty = document.getElementById('cart-empty');
    const cartTotalPrice = document.getElementById('cart-total-price');
    
    if (!cartItemsList) return;
    
    // Очищаем список
    cartItemsList.innerHTML = '';
    
    // Проверяем пустую корзину
    if (cart.length === 0) {
      if (cartEmpty) cartEmpty.style.display = 'block';
      if (cartTotalPrice) cartTotalPrice.textContent = '0 ' + CONFIG.currency;
      return;
    }
    
    if (cartEmpty) cartEmpty.style.display = 'none';
    
    // Добавляем каждый товар
    cart.forEach(item => {
      const itemElement = createCartItemElement(item);
      cartItemsList.appendChild(itemElement);
    });
    
    // Обновляем общую сумму
    if (cartTotalPrice) {
      const totalPrice = getTotalPrice();
      cartTotalPrice.textContent = formatPrice(totalPrice) + ' ' + CONFIG.currency;
    }
  }
  
  // Создание элемента товара в корзине
  function createCartItemElement(item) {
    const itemTotal = (parseFloat(item.price) || 0) * (item.quantity || 1);
    
    const div = document.createElement('div');
    div.className = 'cart-item';
    div.innerHTML = `
      <div class="cart-item-image">
        <img src="${item.image || 'images/no-image.jpg'}" alt="${item.name}">
      </div>
      <div class="cart-item-details">
        <h4 class="cart-item-title">${item.name}</h4>
        <p class="cart-item-price">${formatPrice(item.price)} ${CONFIG.currency} × ${item.quantity}</p>
      </div>
      <div class="cart-item-controls">
        <div class="quantity-controls">
          <button class="quantity-btn minus" data-id="${item.id}">−</button>
          <input type="number" class="quantity-input" value="${item.quantity}" min="1" max="${item.maxQuantity || 10}" data-id="${item.id}">
          <button class="quantity-btn plus" data-id="${item.id}">+</button>
        </div>
        <div class="cart-item-total">
          <strong>${formatPrice(itemTotal)} ${CONFIG.currency}</strong>
        </div>
        <button class="remove-item-btn" data-id="${item.id}" title="Удалить">
          ×
        </button>
      </div>
    `;
    
    return div;
  }
  
  // Обновление страницы корзины (если мы на ней)
  function updateCartPage() {
    // Если это страница корзины
    if (document.querySelector('.cart-page')) {
      renderCartPage();
    }
  }
  
  // Отрисовка страницы корзины
  function renderCartPage() {
    const container = document.querySelector('.cart-page-items');
    const totalElement = document.querySelector('.cart-page-total');
    const shippingElement = document.querySelector('.cart-shipping-info');
    
    if (container) {
      container.innerHTML = '';
      
      if (cart.length === 0) {
        container.innerHTML = `
          <div class="cart-empty-state">
            <div class="empty-icon">🛒</div>
            <h3>Ваша корзина пуста</h3>
            <p>Добавьте товары из каталога</p>
            <a href="catalog.html" class="btn-browse">Перейти в каталог</a>
          </div>
        `;
      } else {
        cart.forEach(item => {
          container.appendChild(createCartPageItemElement(item));
        });
      }
    }
    
    if (totalElement) {
      const total = getTotalPrice();
      const totalWithTax = getTotalWithTax();
      const hasFree = hasFreeShipping();
      
      totalElement.innerHTML = `
        <div class="cart-summary">
          <div class="summary-row">
            <span>Товаров: ${getTotalItems()} шт.</span>
            <span>${formatPrice(total)} ${CONFIG.currency}</span>
          </div>
          <div class="summary-row">
            <span>Доставка:</span>
            <span class="${hasFree ? 'free-shipping' : ''}">
              ${hasFree ? 'Бесплатно' : '500 ' + CONFIG.currency}
            </span>
          </div>
          <div class="summary-row">
            <span>НДС (20%):</span>
            <span>${formatPrice(totalWithTax - total)} ${CONFIG.currency}</span>
          </div>
          <div class="summary-row total-row">
            <strong>Итого к оплате:</strong>
            <strong class="total-price">${formatPrice(totalWithTax + (hasFree ? 0 : 500))} ${CONFIG.currency}</strong>
          </div>
        </div>
      `;
    }
    
    if (shippingElement) {
      const total = getTotalPrice();
      const neededForFree = CONFIG.shippingFreeFrom - total;
      
      if (neededForFree > 0) {
        shippingElement.innerHTML = `
          <div class="shipping-progress">
            <p>Добавьте товаров на ${formatPrice(neededForFree)} ${CONFIG.currency} для бесплатной доставки!</p>
            <div class="progress-bar">
              <div class="progress-fill" style="width: ${(total / CONFIG.shippingFreeFrom) * 100}%"></div>
            </div>
          </div>
        `;
      } else {
        shippingElement.innerHTML = `
          <div class="free-shipping-message">
            🎉 Поздравляем! Вы получили бесплатную доставку!
          </div>
        `;
      }
    }
  }
  
  // Создание элемента товара для страницы корзины
  function createCartPageItemElement(item) {
    const itemTotal = (parseFloat(item.price) || 0) * (item.quantity || 1);
    
    const div = document.createElement('div');
    div.className = 'cart-page-item';
    div.innerHTML = `
      <div class="cart-page-item-content">
        <div class="cart-page-item-image">
          <img src="${item.image || 'images/no-image.jpg'}" alt="${item.name}">
        </div>
        <div class="cart-page-item-info">
          <h3 class="cart-page-item-title">${item.name}</h3>
          <p class="cart-page-item-sku">Артикул: ${item.id}</p>
          <div class="cart-page-item-price">
            <span class="price-current">${formatPrice(item.price)} ${CONFIG.currency}</span>
          </div>
          <div class="cart-page-item-actions">
            <div class="quantity-controls-large">
              <button class="quantity-btn minus" data-id="${item.id}">−</button>
              <input type="number" class="quantity-input-large" value="${item.quantity}" min="1" max="${item.maxQuantity || 10}" data-id="${item.id}">
              <button class="quantity-btn plus" data-id="${item.id}">+</button>
            </div>
            <button class="btn-remove-item" data-id="${item.id}">
              <svg width="20" height="20" viewBox="0 0 24 24">
                <path d="M19,4H15.5L14.5,3H9.5L8.5,4H5V6H19M6,19A2,2 0 0,0 8,21H16A2,2 0 0,0 18,19V7H6V19Z"/>
              </svg>
              Удалить
            </button>
          </div>
        </div>
        <div class="cart-page-item-total">
          <strong>${formatPrice(itemTotal)} ${CONFIG.currency}</strong>
        </div>
      </div>
    `;
    
    return div;
  }
  
  // Форматирование цены
  function formatPrice(price) {
    return parseFloat(price).toLocaleString('ru-RU', {
      minimumFractionDigits: 0,
      maximumFractionDigits: 2
    });
  }
  
  // Показать уведомление
  function showNotification(message, type = 'success') {
    const notification = document.getElementById('cart-notification');
    const productName = document.getElementById('notification-product-name');
    
    if (notification && productName) {
      productName.textContent = message;
      notification.className = `cart-notification show ${type}`;
      
      // Автоматическое скрытие через 3 секунды
      setTimeout(() => {
        notification.classList.remove('show');
      }, 3000);
    } else {
      // Fallback notification
      alert(message);
    }
  }
  
  // Анимация иконки корзины
  function animateCartIcon() {
    const cartIcon = document.querySelector('.cart-icon');
    const cartCount = document.querySelector('.cart-count');
    
    if (cartIcon) {
      cartIcon.style.transform = 'scale(1.2)';
      if (cartCount) cartCount.style.transform = 'scale(1.3)';
      
      setTimeout(() => {
        cartIcon.style.transform = 'scale(1)';
        if (cartCount) cartCount.style.transform = 'scale(1)';
      }, 300);
    }
  }
  
  // Настройка обработчиков событий
  function setupEventListeners() {
    // Открытие/закрытие всплывающей корзины
    const cartLink = document.querySelector('.cart-link');
    const cartPopup = document.getElementById('cart-popup');
    const closeCartBtn = document.getElementById('close-cart');
    
    if (cartLink && cartPopup) {
      cartLink.addEventListener('click', function(e) {
        e.preventDefault();
        cartPopup.classList.toggle('show');
      });
    }
    
    if (closeCartBtn) {
      closeCartBtn.addEventListener('click', function() {
        cartPopup.classList.remove('show');
      });
    }
    
    // Закрытие корзины при клике вне ее
    document.addEventListener('click', function(e) {
      if (cartPopup && cartPopup.classList.contains('show') && 
          !cartPopup.contains(e.target) && 
          !e.target.closest('.cart-link')) {
        cartPopup.classList.remove('show');
      }
    });
    
    // Делегирование событий для кнопок в корзине
    document.addEventListener('click', function(e) {
      const target = e.target;
      
      // Увеличение количества
      if (target.classList.contains('plus') || target.closest('.plus')) {
        const btn = target.classList.contains('plus') ? target : target.closest('.plus');
        const productId = btn.dataset.id;
        const item = cart.find(item => item.id == productId);
        if (item) {
          updateQuantity(productId, item.quantity + 1);
        }
      }
      
      // Уменьшение количества
      if (target.classList.contains('minus') || target.closest('.minus')) {
        const btn = target.classList.contains('minus') ? target : target.closest('.minus');
        const productId = btn.dataset.id;
        const item = cart.find(item => item.id == productId);
        if (item) {
          updateQuantity(productId, item.quantity - 1);
        }
      }
      
      // Удаление товара
      if (target.classList.contains('remove-item-btn') || 
          target.closest('.remove-item-btn') ||
          target.classList.contains('btn-remove-item') ||
          target.closest('.btn-remove-item')) {
        const btn = target.classList.contains('remove-item-btn') ? target : 
                   target.closest('.remove-item-btn') ||
                   target.classList.contains('btn-remove-item') ?
                   target : target.closest('.btn-remove-item');
        const productId = btn.dataset.id;
        removeItem(productId);
      }
    });
    
    // Изменение количества через input
    document.addEventListener('change', function(e) {
      if (e.target.classList.contains('quantity-input') || 
          e.target.classList.contains('quantity-input-large')) {
        const input = e.target;
        const productId = input.dataset.id;
        const newQuantity = parseInt(input.value) || 1;
        updateQuantity(productId, newQuantity);
      }
    });
    
    // Оформление заказа
    const checkoutBtn = document.getElementById('checkout-btn');
    if (checkoutBtn) {
      checkoutBtn.addEventListener('click', function() {
        if (cart.length === 0) {
          showNotification('Корзина пуста', 'warning');
          return;
        }
        
        // Здесь можно добавить логику оформления заказа
        window.location.href = 'checkout.html';
      });
    }
    
    // Кнопки "В корзину" на товарах (делегирование для динамических товаров)
    document.addEventListener('click', function(e) {
      if (e.target.classList.contains('add-to-cart') || 
          e.target.closest('.add-to-cart')) {
        e.preventDefault();
        
        const btn = e.target.classList.contains('add-to-cart') ? 
                   e.target : e.target.closest('.add-to-cart');
        
        const product = {
          id: btn.dataset.id,
          name: btn.dataset.name || 'Товар',
          price: parseFloat(btn.dataset.price) || 0,
          image: btn.dataset.image || '',
          quantity: parseInt(btn.dataset.quantity) || 1
        };
        
        addItem(product);
      }
    });
  }
  
  // Публичные методы
  return {
    init,
    addItem,
    removeItem,
    updateQuantity,
    clearCart,
    getTotalItems,
    getTotalPrice,
    getCart: () => [...cart], // Копия корзины
    // Метод для тестирования
    test: function() {
      addItem({
        id: 'test-1',
        name: 'Тестовый товар',
        price: 1000,
        quantity: 1
      });
    }
  };
})();

// ================ ИНИЦИАЛИЗАЦИЯ ================
document.addEventListener('DOMContentLoaded', function() {
  // Инициализируем корзину
  Cart.init();
  
  // Тестирование (удалить в продакшене)
  // Cart.test();
  
  // Глобальные функции для использования в HTML
  window.hideNotification = function() {
    const notification = document.getElementById('cart-notification');
    if (notification) {
      notification.classList.remove('show');
    }
  };
  
  window.clearCartGlobal = function() {
    Cart.clearCart();
  };
  
  // Добавление товаров с кнопок "В корзину" (для статических товаров)
  document.querySelectorAll('.add-to-cart').forEach(button => {
    button.addEventListener('click', function(e) {
      e.preventDefault();
      
      const product = {
        id: this.dataset.id,
        name: this.dataset.name,
        price: parseFloat(this.dataset.price),
        image: this.dataset.image || '',
        quantity: parseInt(this.dataset.quantity) || 1
      };
      
      Cart.addItem(product);
    });
  });
});