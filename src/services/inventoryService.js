// CoffeeFlow POS - Inventory & BOM Recipe Deduction Service (PRD Section 6.5)
import { INVENTORY_ITEMS, RECIPES } from '../data/seedData';
import { auditService } from './auditService';

class InventoryService {
  constructor() {
    this.items = this.loadItems();
    this.movements = this.loadMovements();
  }

  loadItems() {
    try {
      const saved = localStorage.getItem('coffeeflow_inventory_items');
      if (saved) return JSON.parse(saved);
    } catch (e) {}
    return INVENTORY_ITEMS;
  }

  loadMovements() {
    try {
      const saved = localStorage.getItem('coffeeflow_stock_movements');
      if (saved) return JSON.parse(saved);
    } catch (e) {}
    return [];
  }

  save() {
    try {
      localStorage.setItem('coffeeflow_inventory_items', JSON.stringify(this.items));
      localStorage.setItem('coffeeflow_stock_movements', JSON.stringify(this.movements.slice(0, 200)));
    } catch (e) {}
  }

  // Deduct inventory when order is confirmed / completed based on recipes
  consumeIngredientsForOrder(order, actorName = 'Barista / Kitchen') {
    const movementsCreated = [];

    order.items.forEach(orderItem => {
      // Find matching recipes for this product
      const productRecipes = RECIPES.filter(r => r.product_id === orderItem.product_id);

      productRecipes.forEach(recipe => {
        const totalNeeded = recipe.quantity_required * orderItem.quantity;
        const targetItemIndex = this.items.findIndex(i => i.id === recipe.inventory_item_id);

        if (targetItemIndex > -1) {
          const beforeQty = this.items[targetItemIndex].stock_quantity;
          const afterQty = Math.max(0, beforeQty - totalNeeded);
          this.items[targetItemIndex].stock_quantity = afterQty;

          const movement = {
            id: `mov-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            inventory_item_id: recipe.inventory_item_id,
            item_name: this.items[targetItemIndex].name,
            movement_type: 'CONSUMPTION',
            quantity_delta: -totalNeeded,
            unit: recipe.unit,
            reference_type: 'ORDER_PRODUCTION',
            reference_id: order.id,
            reason: `Konsumsi bahan ${orderItem.quantity}x ${orderItem.product_name} (#${order.order_number})`,
            created_at: new Date().toISOString()
          };

          this.movements.unshift(movement);
          movementsCreated.push(movement);

          auditService.log(
            actorName,
            'STOCK_DEDUCTED_BY_ORDER',
            'INVENTORY',
            recipe.inventory_item_id,
            `Pengurangan stok bahan ${this.items[targetItemIndex].name}: -${totalNeeded} ${recipe.unit} untuk order #${order.order_number}`
          );
        }
      });
    });

    this.save();
    return movementsCreated;
  }

  // Release / return ingredients when a confirmed order is voided / cancelled (PRD Section 6.5)
  releaseIngredientsForOrder(order, actorName = 'Admin') {
    const movementsCreated = [];

    order.items.forEach(orderItem => {
      const productRecipes = RECIPES.filter(r => r.product_id === orderItem.product_id);

      productRecipes.forEach(recipe => {
        const totalReturned = recipe.quantity_required * orderItem.quantity;
        const targetItemIndex = this.items.findIndex(i => i.id === recipe.inventory_item_id);

        if (targetItemIndex > -1) {
          this.items[targetItemIndex].stock_quantity += totalReturned;

          const movement = {
            id: `mov-rel-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            inventory_item_id: recipe.inventory_item_id,
            item_name: this.items[targetItemIndex].name,
            movement_type: 'RELEASE',
            quantity_delta: totalReturned,
            unit: recipe.unit,
            reference_type: 'ORDER_VOID',
            reference_id: order.id,
            reason: `Pengembalian stok void ${orderItem.quantity}x ${orderItem.product_name} (#${order.order_number})`,
            created_at: new Date().toISOString()
          };

          this.movements.unshift(movement);
          movementsCreated.push(movement);

          auditService.log(
            actorName,
            'STOCK_RELEASED_BY_VOID',
            'INVENTORY',
            recipe.inventory_item_id,
            `Pengembalian stok ${this.items[targetItemIndex].name}: +${totalReturned} ${recipe.unit} karena pembatalan order #${order.order_number}`
          );
        }
      });
    });

    this.save();
    return movementsCreated;
  }

  // Manual stock adjustment by Manager / Owner
  adjustStock(itemId, newQty, reason, actorName = 'Manager') {
    const idx = this.items.findIndex(i => i.id === itemId);
    if (idx === -1) return null;

    const beforeQty = this.items[idx].stock_quantity;
    const delta = newQty - beforeQty;
    this.items[idx].stock_quantity = newQty;

    const movement = {
      id: `mov-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      inventory_item_id: itemId,
      item_name: this.items[idx].name,
      movement_type: 'ADJUSTMENT',
      quantity_delta: delta,
      unit: this.items[idx].unit,
      reference_type: 'MANUAL_ADJUSTMENT',
      reference_id: null,
      reason: reason || 'Penyesuaian stok manual / opname',
      created_at: new Date().toISOString()
    };

    this.movements.unshift(movement);
    this.save();

    auditService.log(
      actorName,
      'MANUAL_STOCK_ADJUSTMENT',
      'INVENTORY',
      itemId,
      `Penyesuaian stok ${this.items[idx].name} dari ${beforeQty} ke ${newQty} ${this.items[idx].unit}. Alasan: ${reason}`
    );

    return this.items[idx];
  }

  // Reload from localStorage (useful for cross-tab sync)
  reload() {
    this.items = this.loadItems();
    this.movements = this.loadMovements();
  }

  // Add new raw ingredient item
  addItem({ name, unit, stock_quantity, minimum_stock }, actorName = 'Server') {
    const newItem = {
      id: `inv-${Date.now()}`,
      name: name.trim(),
      unit: unit || 'gram',
      stock_quantity: Number(stock_quantity) || 0,
      minimum_stock: Number(minimum_stock) || 0,
      is_active: true
    };
    this.items.push(newItem);

    if (newItem.stock_quantity > 0) {
      this.movements.unshift({
        id: `mov-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        inventory_item_id: newItem.id,
        item_name: newItem.name,
        movement_type: 'PURCHASE',
        quantity_delta: newItem.stock_quantity,
        unit: newItem.unit,
        reference_type: 'INITIAL_STOCK',
        reference_id: null,
        reason: 'Stok awal bahan baku baru',
        created_at: new Date().toISOString()
      });
    }

    this.save();
    auditService.log(
      actorName,
      'INVENTORY_ITEM_CREATED',
      'INVENTORY',
      newItem.id,
      `Bahan baku baru ditambahkan: ${newItem.name} (${newItem.stock_quantity} ${newItem.unit}, min: ${newItem.minimum_stock} ${newItem.unit})`
    );
    return newItem;
  }

  // Restock / Purchase incoming stock
  restockItem(itemId, addQty, reason, actorName = 'Server') {
    const idx = this.items.findIndex(i => i.id === itemId);
    if (idx === -1) return null;

    const added = Number(addQty) || 0;
    if (added <= 0) return null;

    const beforeQty = this.items[idx].stock_quantity;
    this.items[idx].stock_quantity = beforeQty + added;

    const movement = {
      id: `mov-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      inventory_item_id: itemId,
      item_name: this.items[idx].name,
      movement_type: 'PURCHASE',
      quantity_delta: added,
      unit: this.items[idx].unit,
      reference_type: 'RESTOCK_PURCHASE',
      reference_id: null,
      reason: reason || 'Restok / pembelian bahan baku masuk',
      created_at: new Date().toISOString()
    };

    this.movements.unshift(movement);
    this.save();

    auditService.log(
      actorName,
      'INVENTORY_RESTOCKED',
      'INVENTORY',
      itemId,
      `Restok ${this.items[idx].name}: +${added} ${this.items[idx].unit} (Total: ${this.items[idx].stock_quantity} ${this.items[idx].unit}). Alasan: ${movement.reason}`
    );

    return this.items[idx];
  }

  // Get items running low on stock
  getLowStockItems() {
    return this.items.filter(i => i.stock_quantity <= i.minimum_stock);
  }
}

export const inventoryService = new InventoryService();
