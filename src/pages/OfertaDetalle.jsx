// La vista dividida vive en Ofertas.jsx. Esta ruta sobrevive como enlace
// profundo: selecciona la oferta en la pestaña correcta (o avisa si es de otro rol).
import { useEffect } from 'react';
import { Navigate, useParams } from 'react-router-dom';
import { useApp } from '../store.js';
import { useMotor } from '../lib/motor.js';
import { ofertaPorId } from '../lib/mercado.js';

export default function OfertaDetalle() {
  const { ofertaId } = useParams();
  const { rol } = useMotor();
  const setOfertasUI = useApp((s) => s.setOfertasUI);
  const postuladas = useApp((s) => s.ofertasUI?.postuladas) || [];

  const oferta = ofertaPorId(ofertaId);
  const esOtroRol = Boolean(oferta && rol && oferta.rol !== rol);
  const yaPostulada = postuladas.includes(ofertaId);

  useEffect(() => {
    if (oferta && !esOtroRol) {
      setOfertasUI({ seleccionada: ofertaId, tab: yaPostulada ? 'post' : 'rec' });
    }
  }, [ofertaId, oferta, esOtroRol, yaPostulada, setOfertasUI]);

  return <Navigate to={esOtroRol ? '/ofertas?otroRol=1' : '/ofertas'} replace />;
}
