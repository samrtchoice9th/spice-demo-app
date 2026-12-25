
import React, { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { productUnits, type ProductUnit } from '@/lib/product-units';
import type { Product } from '@/services/productService';
import { suggestItemNames } from '@/lib/item-dictionary';
import { Plus } from 'lucide-react';
import { useProducts } from '@/contexts/ProductsContext';
import { productSchema } from '@/lib/validations';
import { toast } from 'sonner';

interface AddItemDialogProps {
  product?: Product;
  isOpen: boolean;
  onClose: () => void;
}

export const AddItemDialog: React.FC<AddItemDialogProps> = ({ isOpen, onClose, product }) => {
  const [newItemName, setNewItemName] = useState(product?.name ?? '');
  const [unit, setUnit] = useState<ProductUnit>(product?.unit ?? 'kg');
  const [price, setPrice] = useState(product?.price.toString() ?? '');
  const [initialStock, setInitialStock] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const { addProduct, updateProduct, products } = useProducts();

  const nameInput = React.useRef<HTMLInputElement>(null);
  const suggestions = isOpen ? suggestItemNames(newItemName, products) : [];

  const saveItem = async (event: React.FormEvent) => {
    event.preventDefault();
    if (isLoading) return;
    const name = newItemName.trim();
    if (!name) {
      toast.error('Please enter an item name.');
      return;
    }
    if (products.some(p => p.id !== product?.id && p.name.toLowerCase() === name.toLowerCase())) {
      toast.error('An item with this name already exists.');
      return;
    }
    setIsLoading(true);
    try {
      const fields = { name, unit, price: Number(price) };
      if (product) {
        await updateProduct(product.id, fields);
      } else {
        const data = productSchema.parse({ ...fields, current_stock: Number(initialStock) });
        await addProduct({ ...data, unit });
        setUnit('kg');
        setNewItemName('');
        setPrice('');
        setInitialStock('');
      }
      toast.success(product ? 'Item updated successfully!' : 'Item added successfully!');
      onClose();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not save item.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={() => { if (!isLoading) onClose(); }}>
      <DialogContent className="sm:max-w-md max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{product ? 'Edit Item' : 'Add New Item'}</DialogTitle>
        </DialogHeader>
        <form className="space-y-4" onSubmit={saveItem}>
          <div>
            <label htmlFor="itemName" className="block text-sm font-medium text-muted-foreground mb-2">
              Item Name *
            </label>
            <input
              ref={nameInput}
              id="itemName"
              spellCheck
              autoComplete="off"
              maxLength={100}
              required
              type="text"
              value={newItemName}
              onChange={(e) => setNewItemName(e.target.value)}
              className="w-full px-3 py-3 border border-input rounded-md focus:outline-none focus:ring-2 focus:ring-ring bg-background text-foreground"
              placeholder="Enter item name"
              autoFocus
              disabled={isLoading}
            />
            {suggestions.length > 0 && (
              <div className="mt-2 flex flex-wrap gap-1" aria-label="Spelling suggestions">
                {suggestions.map(value => (
                  <Button type="button" size="sm" variant="outline" key={value}
                    disabled={isLoading} onClick={() => {
                      setNewItemName(value);
                      nameInput.current?.focus();
                    }}>
                    {value}
                  </Button>
                ))}
              </div>
            )}
          </div>
          <div>
            <label htmlFor="itemUnit" className="block text-sm font-medium text-muted-foreground mb-2">Quantity unit</label>
            <select id="itemUnit" value={unit} disabled={isLoading}
              onChange={event => setUnit(event.target.value as ProductUnit)}
              className="w-full rounded-md border border-input bg-background px-3 py-3 text-foreground">
              {productUnits.map(option => <option key={option}>{option}</option>)}
            </select>
          </div>
          <div>
            <label htmlFor="price" className="block text-sm font-medium text-muted-foreground mb-2">
              Sales price per {unit} (Rs.)
            </label>
            <input
              id="price" min="0" max="999999" required={Boolean(product)}
              type="number"
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              className="w-full px-3 py-3 border border-input rounded-md focus:outline-none focus:ring-2 focus:ring-ring bg-background text-foreground"
              placeholder="0.00"
              step="0.01"
              disabled={isLoading}
            />
          </div>
          {!product && <div>
            <label htmlFor="initialStock" className="block text-sm font-medium text-muted-foreground mb-2">
              Initial Stock ({unit})
            </label>
            <input
              id="initialStock" min="0"
              type="number"
              value={initialStock}
              onChange={(e) => setInitialStock(e.target.value)}
              className="w-full px-3 py-3 border border-input rounded-md focus:outline-none focus:ring-2 focus:ring-ring bg-background text-foreground"
              placeholder="0.00"
              step={unit === 'kg' ? 'any' : 1}
              disabled={isLoading}
            />
          </div>}
          <div className="flex justify-end space-x-2">
            <Button type="button" variant="outline" onClick={onClose} disabled={isLoading}>
              Cancel
            </Button>
            <Button type="submit" className="flex items-center space-x-2" disabled={isLoading}>
              {!product && <Plus size={16} />}
              <span>{isLoading ? 'Saving...' : product ? 'Save Changes' : 'Add Item'}</span>
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};
