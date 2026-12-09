import { useProfile } from '../../../state/useProfile';
import { Section } from '../../components/ui';

export function CategoriesSection() {
  const { categories, saveCategory } = useProfile();
  return (
    <Section title="Categorías" hint="Nombre y color de cada tipo de actividad.">
      {categories.map((c) => (
        <div key={c.id} className="flex items-center gap-2">
          <input type="color" value={c.color} aria-label={`Color de ${c.name}`}
            className="h-8 w-10 cursor-pointer p-0.5"
            onChange={(e) => void saveCategory({ ...c, color: e.target.value })} />
          <span className="w-6 text-center">{c.icon}</span>
          <input className="flex-1" value={c.name}
            onChange={(e) => e.target.value.trim() &&
              void saveCategory({ ...c, name: e.target.value })} />
        </div>
      ))}
    </Section>
  );
}
