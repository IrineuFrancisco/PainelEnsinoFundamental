import React, { useState, useEffect, useRef } from 'react';
import { Loader2, ImageOff } from 'lucide-react';
import { fetchCardapioHojeSupabase } from '../utils/supabaseClient';
import { getBrasiliaTimeParts, getPeriodoRefeicaoAtual, getSyncedDate } from '../utils/timeSync';

const POLLING_INTERVAL_MS = 15000; // 15 segundos

export default function CardapioEscolar({ syncedDate }) {
  const currentDate = syncedDate || getSyncedDate();
  const { diaSemanaNome } = getBrasiliaTimeParts(currentDate);
  const periodoAtual = getPeriodoRefeicaoAtual(currentDate);

  const [cardapioHoje, setCardapioHoje] = useState(null);
  const [loading, setLoading] = useState(true);
  const [imgError, setImgError] = useState(false);

  const dateRef = useRef(currentDate);
  dateRef.current = currentDate;

  useEffect(() => {
    let isMounted = true;

    async function carregarCardapio(isInitial = false) {
      if (isInitial) {
        setLoading(true);
      }

      const res = await fetchCardapioHojeSupabase(dateRef.current);
      if (!isMounted) return;

      if (res.success) {
        setCardapioHoje(res.cardapio);
      }

      if (isInitial) {
        setLoading(false);
      }
    }

    carregarCardapio(true);

    const interval = setInterval(() => {
      carregarCardapio(false);
    }, POLLING_INTERVAL_MS);

    return () => {
      isMounted = false;
      clearInterval(interval);
    };
  }, [diaSemanaNome]);

  useEffect(() => {
    setImgError(false);
  }, [cardapioHoje?.imagemUrl]);

  if (loading) {
    return (
      <div className="cardapio-card-large cardapio-state-box">
        <Loader2 size={38} className="cardapio-spinner" />
        <p className="cardapio-state-text">Carregando cardápio...</p>
      </div>
    );
  }

  if (!cardapioHoje || !cardapioHoje.refeicoes || cardapioHoje.refeicoes.length === 0) {
    return (
      <div className="cardapio-card-large cardapio-state-box">
        <span className="cardapio-state-emoji" aria-hidden="true">🍽️</span>
        <span className="cardapio-day-badge">{diaSemanaNome}</span>
        <p className="cardapio-state-text">Cardápio não disponível para hoje.</p>
      </div>
    );
  }

  const refeicaoAtual =
    cardapioHoje.refeicoes.find((r) => r.chave === periodoAtual.chave) ||
    cardapioHoje.refeicoes[0];

  const accentColor = cardapioHoje.cor || '#10B981';
  const icone = cardapioHoje.icone || '🍽️';
  const tituloPeriodo =
    refeicaoAtual.chave === periodoAtual.chave
      ? periodoAtual.titulo
      : refeicaoAtual.periodo;

  return (
    <div
      className="cardapio-card-large cardapio-hoje-card"
      style={{ borderTop: `6px solid ${accentColor}` }}
    >
      <div className="cardapio-hoje-header">
        <div className="cardapio-hoje-dia">
          <span className="cardapio-hoje-icone" aria-hidden="true">{icone}</span>
          <span className="cardapio-hoje-titulo">{cardapioHoje.titulo}</span>
        </div>
        <span
          className="cardapio-periodo-badge"
          style={{ backgroundColor: accentColor }}
        >
          {periodoAtual.label}
        </span>
      </div>

      <div className="cardapio-section cardapio-hoje-body">
        <h3 className="cardapio-sub-title">{tituloPeriodo}:</h3>
        <ul className="cardapio-bullet-list">
          {refeicaoAtual.itensLista && refeicaoAtual.itensLista.length > 0 ? (
            refeicaoAtual.itensLista.map((item, idx) => (
              <li key={idx}>• {item}</li>
            ))
          ) : (
            <li>• {refeicaoAtual.itens}</li>
          )}
        </ul>
      </div>

      {cardapioHoje.imagemUrl && (
        <div className="cardapio-media-wrapper">
          {!imgError ? (
            <img
              src={cardapioHoje.imagemUrl}
              alt={`Cardápio de ${cardapioHoje.titulo}`}
              className="cardapio-media-img"
              loading="lazy"
              referrerPolicy="no-referrer"
              onError={() => setImgError(true)}
            />
          ) : (
            <div className="cardapio-media-fallback">
              <ImageOff size={20} />
              <span>Imagem do cardápio indisponível</span>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
