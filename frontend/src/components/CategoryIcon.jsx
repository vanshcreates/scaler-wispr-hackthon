import {
  Coffee,
  Droplets,
  Flame,
  Milk,
  Package,
  Wheat,
} from 'lucide-react';

export function CategoryIcon({ category, size = 18 }) {
  switch (category) {
    case 'Grains & Flour':
      return <Wheat size={size} className="text-[#B45309]" />;
    case 'Dairy & Eggs':
      return <Milk size={size} className="text-[#1D4ED8]" />;
    case 'Oils & Ghee':
      return <Droplets size={size} className="text-[#D97706]" />;
    case 'Pulses & Spices':
      return <Flame size={size} className="text-[#DC2626]" />;
    case 'Tea & Snacks':
      return <Coffee size={size} className="text-[#16A34A]" />;
    case 'Household':
    default:
      return <Package size={size} className="text-[#475569]" />;
  }
}

export function getCategoryBg(category) {
  switch (category) {
    case 'Grains & Flour':
      return 'bg-[#FEF3C7]/70';
    case 'Dairy & Eggs':
      return 'bg-[#DBEAFE]/70';
    case 'Oils & Ghee':
      return 'bg-[#FFEDD5]/70';
    case 'Pulses & Spices':
      return 'bg-[#FEE2E2]/70';
    case 'Tea & Snacks':
      return 'bg-[#DCFCE7]/70';
    case 'Household':
    default:
      return 'bg-[#F1F5F9]';
  }
}
