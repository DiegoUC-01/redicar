# Actualización: marca de productos

Antes de usar el inventario actualizado, ejecutar una sola vez en Supabase → SQL Editor:

```sql
ALTER TABLE public.productos
ADD COLUMN IF NOT EXISTS marca VARCHAR(80);
```

La columna es opcional para mantener compatibles los productos que ya existen. No elimina ni modifica los datos actuales.
