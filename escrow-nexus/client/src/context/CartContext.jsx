import React, { createContext, useContext, useEffect, useState } from 'react';

const CartContext = createContext(null);

export function CartProvider({ children }) {
  const [items, setItems] = useState(() => {
    try {
      const saved = localStorage.getItem('escrow_nexus_cart');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    localStorage.setItem('escrow_nexus_cart', JSON.stringify(items));
  }, [items]);

  const addToCart = (product, quantity = 1, variant = 'Standard') => {
    setItems((prev) => {
      const idx = prev.findIndex((i) => i.product.id === product.id && i.variant === variant);
      if (idx > -1) {
        const updated = [...prev];
        updated[idx] = {
          ...updated[idx],
          quantity: Math.min(product.stock, updated[idx].quantity + quantity),
        };
        return updated;
      }
      return [...prev, { product, quantity, variant }];
    });
  };

  const updateQuantity = (productId, variant, quantity) => {
    if (quantity <= 0) {
      removeFromCart(productId, variant);
      return;
    }
    setItems((prev) =>
      prev.map((i) =>
        i.product.id === productId && i.variant === variant ? { ...i, quantity } : i
      )
    );
  };

  const removeFromCart = (productId, variant) => {
    setItems((prev) => prev.filter((i) => !(i.product.id === productId && i.variant === variant)));
  };

  const clearCart = () => setItems([]);

  const totalCount = items.reduce((sum, i) => sum + i.quantity, 0);
  const grandSubtotalMinor = items.reduce((sum, i) => sum + i.product.priceMinor * i.quantity, 0);

  // Group items by vendor automatically for multi-vendor checkout
  const groupedByVendor = items.reduce((acc, item) => {
    const vid = item.product.vendorId;
    if (!acc[vid]) {
      acc[vid] = {
        vendorId: vid,
        vendorName: item.product.vendor?.businessName || item.product.vendor?.name || 'Verified Vendor',
        items: [],
        subtotalMinor: 0,
      };
    }
    acc[vid].items.push(item);
    acc[vid].subtotalMinor += item.product.priceMinor * item.quantity;
    return acc;
  }, {});

  return (
    <CartContext.Provider
      value={{
        items,
        totalCount,
        grandSubtotalMinor,
        groupedByVendor: Object.values(groupedByVendor),
        addToCart,
        updateQuantity,
        removeFromCart,
        clearCart,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  return useContext(CartContext);
}
