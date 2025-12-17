import { useState, useEffect } from 'react';
import { fetchMenuData } from './services/api';
import { ShoppingCart, Phone } from 'lucide-react';
import './index.css';

function App() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [cart, setCart] = useState([]);
  const [isCartOpen, setIsCartOpen] = useState(false);

  // Checkout State
  const [cartStep, setCartStep] = useState('cart'); // 'cart' | 'checkout'
  const [customerName, setCustomerName] = useState('');
  const [orderType, setOrderType] = useState('pickup'); // 'pickup' | 'delivery'
  const [address, setAddress] = useState({
    street: '',
    number: '',
    neighborhood: '',
    complement: '',
    reference: ''
  });

  // Modal State
  const [selectedItem, setSelectedItem] = useState(null);
  const [itemQuantity, setItemQuantity] = useState(1);
  const [itemNote, setItemNote] = useState('');
  const [selectedAddons, setSelectedAddons] = useState([]);

  useEffect(() => {
    fetchMenuData().then(result => {
      setData(result);
      setLoading(false);
    });
  }, []);

  const openModal = (item, categoryAddons) => {
    setSelectedItem({ ...item, availableAddons: categoryAddons || [] });
    setItemQuantity(1);
    setItemNote('');
    setSelectedAddons([]);
  };

  const closeModal = () => {
    setSelectedItem(null);
  };

  const toggleAddon = (addon) => {
    if (selectedAddons.find(a => a.name === addon.name)) {
      setSelectedAddons(prev => prev.filter(a => a.name !== addon.name));
    } else {
      setSelectedAddons(prev => [...prev, addon]);
    }
  };

  const confirmAddToCart = () => {
    if (!selectedItem) return;

    const totalPrice = (selectedItem.price + selectedAddons.reduce((acc, add) => acc + add.price, 0)) * itemQuantity;

    const cartItem = {
      ...selectedItem,
      quantity: itemQuantity,
      note: itemNote,
      addons: selectedAddons,
      totalPrice: totalPrice,
      unitPrice: selectedItem.price + selectedAddons.reduce((acc, add) => acc + add.price, 0)
    };

    setCart(prev => [...prev, cartItem]);
    closeModal();
    // setIsCartOpen(true); // Removed auto-open
    setCartStep('cart'); // Reset to cart view when adding item
  };

  const removeFromCart = (index) => {
    setCart(prev => prev.filter((_, i) => i !== index));
  };

  const handleAddressChange = (e) => {
    const { name, value } = e.target;
    setAddress(prev => ({ ...prev, [name]: value }));
  };

  // Safe checks for settings
  const { settings, categories } = data || {};
  const deliveryFee = settings?.DELIVERY_FEE ? parseFloat(String(settings.DELIVERY_FEE).replace(',', '.')) : 0;

  const subtotal = cart.reduce((acc, item) => acc + item.totalPrice, 0);
  const finalTotal = orderType === 'delivery' ? subtotal + deliveryFee : subtotal;

  const handleCheckout = () => {
    if (!data?.settings?.PHONE) {
      alert("Loja sem telefone configurado!");
      return;
    }

    if (!customerName.trim()) {
      alert("Por favor, digite seu nome.");
      return;
    }

    if (orderType === 'delivery') {
      if (!address.street || !address.number || !address.neighborhood) {
        alert("Por favor, preencha Rua, Número e Bairro.");
        return;
      }
    }

    const phone = String(data.settings.PHONE).replace(/\D/g, '');

    let message = `*NOVO PEDIDO - ${settings.RESTAURANT_NAME || 'Restaurante'}*\n\n`;
    message += `*Cliente:* ${customerName}\n`;
    message += `*Tipo:* ${orderType === 'delivery' ? 'Entrega' : 'Retirada'}\n\n`;

    message += `*ITENS:*\n`;
    cart.forEach(item => {
      message += `${item.quantity}x ${item.name}`;
      if (item.addons.length > 0) {
        const addonsText = item.addons.map(a => `+ ${a.name}`).join(', ');
        message += ` (${addonsText})`;
      }
      message += ` -> R$ ${item.totalPrice.toFixed(2)}\n`;
      if (item.note) message += `   Obs: ${item.note}\n`;
    });

    message += `\n*RESUMO:*\n`;
    message += `Subtotal: R$ ${subtotal.toFixed(2)}\n`;
    if (orderType === 'delivery') {
      message += `Taxa de Entrega: R$ ${deliveryFee.toFixed(2)}\n`;
    }
    message += `*TOTAL: R$ ${finalTotal.toFixed(2)}*\n`;

    if (orderType === 'delivery') {
      message += `\n📍 *Endereço:*\n`;
      message += `${address.street}, ${address.number}\n`;
      message += `${address.neighborhood}\n`;
      if (address.complement) message += `Comp: ${address.complement}\n`;
      if (address.reference) message += `Ref: ${address.reference}`;
    }

    const url = `https://wa.me/${phone}?text=${encodeURIComponent(message)}`;
    window.open(url, '_blank');

    // Clear order data
    setCart([]);
    setCustomerName('');
    setCartStep('cart');
    setIsCartOpen(false);
  };

  if (loading) return <div className="loading">Carregando cardápio...</div>;
  if (!data) return <div className="error">Erro ao carregar cardápio. Verifique a URL da planilha.</div>;

  const primaryColor = settings.COLOR_PRIMARY || '#ff4757';
  const restaurantName = settings.RESTAURANT_NAME || "Seu Restaurante";
  const restaurantDesc = settings.RESTAURANT_DESCRIPTION || "O melhor sabor da cidade";
  const bgImage = settings.BANNER_IMAGE || "https://images.unsplash.com/photo-1555396273-367ea4eb4db5?w=1080&q=80";

  return (
    <div className="app" style={{ '--primary': primaryColor }}>
      {/* Hero Section */}
      <header className="hero" style={{ backgroundImage: `linear-gradient(rgba(0,0,0,0.5), rgba(0,0,0,0.7)), url(${bgImage})` }}>
        <div className="hero-content">
          <h1>{restaurantName}</h1>
          <p className="hero-desc">{restaurantDesc}</p>
          <div className="hero-info">
            {settings.ADDRESS && <p>📍 {settings.ADDRESS}</p>}
            {settings.HOURS && <p>🕒 {settings.HOURS}</p>}
          </div>
        </div>
      </header>

      {/* Sticky Category Nav */}
      <nav className="category-nav">
        {categories.map(cat => (
          <a key={cat.id} href={`#${cat.id}`} className="nav-link">
            {cat.name}
          </a>
        ))}
      </nav>

      <main className="menu-container">
        {categories.map(category => (
          <section key={category.id} id={category.id} className="category-section">
            <h2 className="category-title">{category.name}</h2>
            {category.description && <p className="category-desc">{category.description}</p>}

            <div className="items-grid">
              {category.items.map((item, idx) => (
                <article key={idx} className="menu-item">
                  <div className="item-text">
                    <h3>{item.name}</h3>
                    <p className="item-desc">{item.description}</p>
                    <span className="price">R$ {item.price.toFixed(2)}</span>
                  </div>
                  <div className="item-media">
                    {item.image &&
                      <img
                        src={item.image}
                        alt={item.name}
                        className="item-image"
                        referrerPolicy="no-referrer"
                        onError={(e) => { e.target.onerror = null; e.target.src = 'https://placehold.co/600x400?text=Foto+Indispon%C3%ADvel'; }}
                      />
                    }
                    <button onClick={() => openModal(item, category.addons)} className="add-btn">
                      +
                    </button>
                  </div>
                </article>
              ))}
            </div>
          </section>
        ))}
      </main>

      {/* Item Details Modal */}
      {selectedItem && (
        <div className="modal-overlay" onClick={(e) => e.target === e.currentTarget && closeModal()}>
          <div className="modal-content">
            <button className="close-modal" onClick={closeModal}>X</button>
            {selectedItem.image &&
              <img
                src={selectedItem.image}
                alt={selectedItem.name}
                className="modal-image"
                referrerPolicy="no-referrer"
                onError={(e) => { e.target.onerror = null; e.target.src = 'https://placehold.co/600x400?text=Foto+Indispon%C3%ADvel'; }}
              />
            }

            <div className="modal-body">
              <h2>{selectedItem.name}</h2>
              <p className="modal-desc">{selectedItem.description}</p>
              <span className="modal-price">R$ {selectedItem.price.toFixed(2)}</span>

              {selectedItem.availableAddons && selectedItem.availableAddons.length > 0 && (
                <div className="addons-section">
                  <h3>Adicionais</h3>
                  <div className="addons-list">
                    {selectedItem.availableAddons.map((addon, idx) => (
                      <label key={idx} className="addon-item">
                        <input
                          type="checkbox"
                          checked={selectedAddons.some(a => a.name === addon.name)}
                          onChange={() => toggleAddon(addon)}
                        />
                        <span className="addon-name">{addon.name}</span>
                        <span className="addon-price">+ R$ {addon.price.toFixed(2)}</span>
                      </label>
                    ))}
                  </div>
                </div>
              )}

              <div className="notes-section">
                <h3>Observações</h3>
                <textarea
                  placeholder="Ex: Sem cebola..."
                  value={itemNote}
                  onChange={(e) => setItemNote(e.target.value)}
                  rows={2}
                />
              </div>

              <div className="modal-footer">
                <div className="qty-control">
                  <button onClick={() => setItemQuantity(Math.max(1, itemQuantity - 1))}>-</button>
                  <span>{itemQuantity}</span>
                  <button onClick={() => setItemQuantity(itemQuantity + 1)}>+</button>
                </div>
                <button className="confirm-add-btn" onClick={confirmAddToCart}>
                  Adicionar R$ {((selectedItem.price + selectedAddons.reduce((acc, a) => acc + a.price, 0)) * itemQuantity).toFixed(2)}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Floating Cart Button */}
      {cart.length > 0 && (
        <div className="floating-cart">
          <button className="cart-fab" onClick={() => setIsCartOpen(true)}>
            <ShoppingCart size={24} />
            <span className="fab-badge">{cart.reduce((acc, item) => acc + item.quantity, 0)}</span>
            <span className="fab-total">R$ {finalTotal.toFixed(2)}</span>
          </button>
        </div>
      )}

      {/* Cart Overlay */}
      {isCartOpen && (
        <div className="cart-overlay" onClick={(e) => e.target === e.currentTarget && setIsCartOpen(false)}>
          <div className="cart-content">
            <header className="cart-header">
              {cartStep === 'checkout' && (
                <button onClick={() => setCartStep('cart')} className="back-btn" style={{ marginRight: '10px' }}>
                  ← Voltar
                </button>
              )}
              <h2>{cartStep === 'cart' ? 'Seu Pedido' : 'Finalizar Pedido'}</h2>
              <button onClick={() => setIsCartOpen(false)} className="close-btn">X</button>
            </header>

            <div className="cart-scroll-area">
              {/* STEP 1: CART ITEMS */}
              {cartStep === 'cart' && (
                <>
                  <ul className="cart-items">
                    {cart.length === 0 ? (
                      <div className="empty-cart">Seu carrinho está vazio</div>
                    ) : (
                      cart.map((item, idx) => (
                        <li key={idx} className="cart-item">
                          <div className="cart-item-info">
                            <div className="cart-item-header">
                              <span className="qty-badge">{item.quantity}x</span>
                              <span className="cart-item-name">{item.name}</span>
                            </div>
                            {item.addons.length > 0 && (
                              <p className="cart-item-details">
                                + {item.addons.map(a => a.name).join(', ')}
                              </p>
                            )}
                            {item.note && (
                              <p className="cart-item-note">Obs: {item.note}</p>
                            )}
                            <span className="cart-price">R$ {item.totalPrice.toFixed(2)}</span>
                          </div>
                          <button onClick={() => removeFromCart(idx)} className="remove-btn">Remover</button>
                        </li>
                      ))
                    )}
                  </ul>
                </>
              )}

              {/* STEP 2: CHECKOUT DETAILS */}
              {cartStep === 'checkout' && (
                <div className="checkout-form">
                  <div className="form-group" style={{ marginBottom: '1rem' }}>
                    <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: '500' }}>Seu Nome (Obrigatório):</label>
                    <input
                      type="text"
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      placeholder="Digite seu nome..."
                      className="form-input"
                      style={{ width: '100%' }}
                    />
                  </div>

                  <div className="cart-options">
                    <h3>Tipo de Entrega</h3>
                    <div className="delivery-toggle">
                      <label className={orderType === 'pickup' ? 'active' : ''}>
                        <input type="radio" name="orderType" value="pickup" checked={orderType === 'pickup'} onChange={() => setOrderType('pickup')} />
                        Retirada no Balcão
                      </label>
                      <label className={orderType === 'delivery' ? 'active' : ''}>
                        <input type="radio" name="orderType" value="delivery" checked={orderType === 'delivery'} onChange={() => setOrderType('delivery')} />
                        Entrega (+ R$ {deliveryFee.toFixed(2)})
                      </label>
                    </div>

                    {orderType === 'delivery' && (
                      <div className="address-form">
                        <label>Endereço de Entrega:</label>
                        <input
                          type="text"
                          name="street"
                          placeholder="Rua"
                          value={address.street}
                          onChange={handleAddressChange}
                          className="form-input full-width"
                        />
                        <div className="form-row">
                          <input
                            type="text"
                            name="number"
                            placeholder="Número"
                            value={address.number}
                            onChange={handleAddressChange}
                            className="form-input"
                            style={{ flex: '0 0 80px' }}
                          />
                          <input
                            type="text"
                            name="neighborhood"
                            placeholder="Bairro"
                            value={address.neighborhood}
                            onChange={handleAddressChange}
                            className="form-input"
                            style={{ flex: 1 }}
                          />
                        </div>
                        <input
                          type="text"
                          name="complement"
                          placeholder="Complemento (Apto, Bloco)"
                          value={address.complement}
                          onChange={handleAddressChange}
                          className="form-input full-width"
                        />
                        <input
                          type="text"
                          name="reference"
                          placeholder="Ponto de Referência"
                          value={address.reference}
                          onChange={handleAddressChange}
                          className="form-input full-width"
                        />
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>

            <div className="cart-footer">
              <div className="summary-row">
                <span>Subtotal</span>
                <span>R$ {subtotal.toFixed(2)}</span>
              </div>

              {cartStep === 'checkout' && orderType === 'delivery' && (
                <div className="summary-row fee">
                  <span>Taxa de Entrega</span>
                  <span>R$ {deliveryFee.toFixed(2)}</span>
                </div>
              )}

              <div className="total-row">
                <span>Total</span>
                <span className="total-price">R$ {finalTotal.toFixed(2)}</span>
              </div>

              {cartStep === 'cart' ? (
                <button
                  onClick={() => setCartStep('checkout')}
                  className="checkout-btn"
                  disabled={cart.length === 0}
                >
                  Finalizar Pedido
                </button>
              ) : (
                <button onClick={handleCheckout} className="checkout-btn">
                  <Phone size={18} /> Enviar no WhatsApp
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
