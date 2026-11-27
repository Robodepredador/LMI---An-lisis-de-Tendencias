// La vista dividida vive en Ofertas.jsx. Esta ruta sobrevive como enlace
// profundo: selecciona la oferta y manda a la vista dividida.
import { useEffect } from 'react';
import { Navigate, useParams } from 'react-router-dom';
import { useApp } from '../store.js';
import { ofertaPorId } from '../lib/mercado.js';

export default function OfertaDetalle() {
  const { ofertaId } = useParams();
  const setOfertasUI = useApp((s) => s.setOfertasUI);
  const existe = Boolean(ofertaPorId(ofertaId));
  useEffect(() => {
    if (existe) setOfertasUI({ seleccionada: ofertaId, tab: 'rec' });
  }, [ofertaId, existe, setOfertasUI]);
  return <Navigate to="/ofertas" replace />;
}
