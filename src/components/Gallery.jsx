import { useEffect, useRef, useState } from 'react'
import { usePersistentState } from '../hooks/usePersistentState.js'
import { fileToDataUrl } from '../lib/store.js'
import {
  IconCaption,
  IconCheck,
  IconClose,
  IconMinus,
  IconPlus,
  IconReplace,
  IconTrash,
} from './Icons.jsx'

const CARD_GAP = 230
const CAPTION_MAX = 40
const SWIPE_THRESHOLD = 48
const MIN_CARDS = 1
const MAX_CARDS = 30

function createEmptyCard() {
  return {
    id: crypto.randomUUID(),
    src: '',
    caption: '',
    createdAt: new Date().toISOString(),
  }
}

function isFilled(card) {
  return Boolean(card?.src)
}

export default function Gallery() {
  const [cards, setCards] = usePersistentState('gallery-photos', [createEmptyCard()])
  const [centerIndex, setCenterIndex] = useState(0)
  const [activeIndex, setActiveIndex] = useState(null)
  const [editingId, setEditingId] = useState(null)
  const [captionDraft, setCaptionDraft] = useState('')
  const slotInputRef = useRef(null)
  const pendingAction = useRef(null)
  const dragStart = useRef(null)
  const wheelLock = useRef(false)
  const stageRef = useRef(null)
  const captionInputRef = useRef(null)

  const filledPhotos = cards.filter(isFilled)
  const lightboxPhoto = activeIndex != null ? filledPhotos[activeIndex] : null
  const centered = cards[centerIndex]

  useEffect(() => {
    if (cards.length === 0) setCards([createEmptyCard()])
  }, [cards.length])

  useEffect(() => {
    setCenterIndex((index) => Math.min(index, Math.max(0, cards.length - 1)))
  }, [cards.length])

  useEffect(() => {
    const stage = stageRef.current
    if (!stage) return undefined

    function onWheel(event) {
      const delta = Math.abs(event.deltaX) > Math.abs(event.deltaY) ? event.deltaX : event.deltaY
      if (Math.abs(delta) < 18) return
      event.preventDefault()
      if (wheelLock.current) return
      wheelLock.current = true
      go(delta > 0 ? 1 : -1)
      window.setTimeout(() => {
        wheelLock.current = false
      }, 280)
    }

    stage.addEventListener('wheel', onWheel, { passive: false })
    return () => stage.removeEventListener('wheel', onWheel)
  }, [cards.length])

  useEffect(() => {
    if (editingId) captionInputRef.current?.focus()
  }, [editingId])

  function go(step) {
    setCenterIndex((index) => Math.min(cards.length - 1, Math.max(0, index + step)))
    setEditingId(null)
  }

  function openPicker(action) {
    pendingAction.current = action
    slotInputRef.current?.click()
  }

  function addCard() {
    if (cards.length >= MAX_CARDS) return
    const next = createEmptyCard()
    setCards((current) => [...current, next])
    setCenterIndex(cards.length)
    setEditingId(null)
  }

  function removeCard(id) {
    setCards((current) => {
      if (current.length <= MIN_CARDS) {
        return current.map((card) => (card.id === id ? createEmptyCard() : card))
      }
      return current.filter((card) => card.id !== id)
    })
    setActiveIndex(null)
    setEditingId(null)
  }

  function shrinkCards() {
    if (cards.length <= MIN_CARDS) return
    setCards((current) => current.slice(0, -1))
    setActiveIndex(null)
    setEditingId(null)
  }

  async function handleFile(event) {
    const file = event.target.files?.[0]
    if (!file) return
    const src = await fileToDataUrl(file, 1400, 0.82)
    const action = pendingAction.current

    if (action?.type === 'replace' && action.id) {
      setCards((current) =>
        current.map((card) => (card.id === action.id ? { ...card, src } : card)),
      )
    } else if (action?.id) {
      setCards((current) =>
        current.map((card) =>
          card.id === action.id
            ? { ...card, src, caption: card.caption || '', createdAt: new Date().toISOString() }
            : card,
        ),
      )
    } else {
      const next = {
        ...createEmptyCard(),
        src,
      }
      setCards((current) => [...current, next])
      setCenterIndex(cards.length)
    }

    pendingAction.current = null
    event.target.value = ''
  }

  function startEditCaption(card) {
    setEditingId(card.id)
    setCaptionDraft(card.caption ?? '')
  }

  function saveCaption(id = editingId) {
    if (!id) return
    const nextCaption = captionDraft.trim()
    setCards((current) =>
      current.map((card) => (card.id === id ? { ...card, caption: nextCaption } : card)),
    )
    setEditingId(null)
  }

  function openLightbox(index) {
    setActiveIndex(index)
    setCaptionDraft(filledPhotos[index]?.caption ?? '')
    setEditingId(filledPhotos[index]?.id ?? null)
  }

  function moveLightbox(step) {
    if (filledPhotos.length === 0) return
    const next = (activeIndex + step + filledPhotos.length) % filledPhotos.length
    setActiveIndex(next)
    setCaptionDraft(filledPhotos[next]?.caption ?? '')
    setEditingId(filledPhotos[next]?.id ?? null)
  }

  function handleCardClick(index, card) {
    if (index !== centerIndex) {
      setCenterIndex(index)
      setEditingId(null)
      return
    }
    if (isFilled(card)) {
      openLightbox(filledPhotos.findIndex((item) => item.id === card.id))
      return
    }
    openPicker({ type: 'fill', id: card.id })
  }

  function isInteractiveTarget(target) {
    const el = target instanceof Element ? target : target?.parentElement
    return Boolean(
      el?.closest('button, input, a, label, textarea, .card-actions, .caption-edit, .photo-meta, .gallery-count'),
    )
  }

  function onPointerDown(event) {
    if (event.button != null && event.button !== 0) return
    if (isInteractiveTarget(event.target)) return
    dragStart.current = { x: event.clientX }
  }

  function onPointerUp(event) {
    if (dragStart.current == null) return
    const delta = event.clientX - dragStart.current.x
    dragStart.current = null
    if (isInteractiveTarget(event.target)) return
    if (delta > SWIPE_THRESHOLD) go(-1)
    if (delta < -SWIPE_THRESHOLD) go(1)
  }

  return (
    <section className="section gallery-section" id="gallery">
      <div className="section-inner">
        <div className="section-head split">
          <div>
            <p className="eyebrow">Photos</p>
            <h2 className="display-lg">갤러리</h2>
            <p>추억을 남기고, 공유해보세요.</p>
          </div>
          <div className="gallery-count">
            <button
              type="button"
              className="btn-icon sm"
              onClick={shrinkCards}
              aria-label="카드 줄이기"
              disabled={cards.length <= MIN_CARDS}
            >
              <IconMinus />
            </button>
            <span className="gallery-count-num">{cards.length}칸</span>
            <button
              type="button"
              className="btn-icon sm"
              onClick={addCard}
              aria-label="카드 추가"
              disabled={cards.length >= MAX_CARDS}
            >
              <IconPlus />
            </button>
          </div>
        </div>

        <input
          ref={slotInputRef}
          className="sr-only"
          type="file"
          accept="image/*"
          onChange={handleFile}
        />

        <div
          className="gallery-stage"
          ref={stageRef}
          onPointerDown={onPointerDown}
          onPointerUp={onPointerUp}
          onPointerCancel={() => {
            dragStart.current = null
          }}
        >
          <button
            type="button"
            className="btn-icon gallery-arrow prev"
            onPointerDown={(event) => event.stopPropagation()}
            onClick={() => go(-1)}
            aria-label="이전 사진"
            disabled={centerIndex === 0}
          >
            ‹
          </button>

          <div className="gallery-track">
            {cards.map((card, index) => {
              const offset = index - centerIndex
              const distance = Math.abs(offset)
              const blur = distance === 0 ? 0 : Math.min(2.4 + distance * 5.5, 18)
              const scale = Math.max(0.72, 1 - distance * 0.1)
              const opacity = Math.max(0.28, 1 - distance * 0.24)
              const filled = isFilled(card)
              const isEditing = filled && editingId === card.id && activeIndex == null
              return (
                <article
                  className={`photo-card ${distance === 0 ? 'is-center' : 'is-side'}`}
                  key={card.id}
                  style={{
                    '--x': `${offset * CARD_GAP}px`,
                    '--scale': scale,
                    '--opacity': opacity,
                    '--blur': `${blur}px`,
                    '--z': 10 - distance,
                  }}
                >
                  <button
                    type="button"
                    className="photo-hit"
                    onPointerDown={(event) => event.stopPropagation()}
                    onClick={() => handleCardClick(index, card)}
                  >
                    <div className="photo-frame">
                      {filled ? (
                        <img src={card.src} alt={card.caption || '업로드한 사진'} />
                      ) : (
                        <span className="empty-slot compact">
                          <IconPlus size={22} />
                        </span>
                      )}
                    </div>
                  </button>

                  {distance === 0 && (
                    <div
                      className="card-actions"
                      onPointerDown={(event) => event.stopPropagation()}
                      onClick={(event) => event.stopPropagation()}
                    >
                      {filled && (
                        <>
                          <button
                            type="button"
                            className="btn-icon sm"
                            aria-label="사진 바꾸기"
                            onClick={(event) => {
                              event.stopPropagation()
                              openPicker({ type: 'replace', id: card.id })
                            }}
                          >
                            <IconReplace />
                          </button>
                          <button
                            type="button"
                            className="btn-icon sm"
                            aria-label="한 줄 남기기"
                            onClick={(event) => {
                              event.stopPropagation()
                              startEditCaption(card)
                            }}
                          >
                            <IconCaption />
                          </button>
                        </>
                      )}
                      <button
                        type="button"
                        className="btn-icon sm"
                        aria-label="카드 삭제"
                        onClick={(event) => {
                          event.stopPropagation()
                          removeCard(card.id)
                        }}
                      >
                        <IconTrash />
                      </button>
                    </div>
                  )}

                  <div className="photo-meta">
                    {isEditing ? (
                      <form
                        className="caption-edit"
                        onSubmit={(event) => {
                          event.preventDefault()
                          saveCaption(card.id)
                        }}
                        onPointerDown={(event) => event.stopPropagation()}
                      >
                        <input
                          ref={captionInputRef}
                          className="caption-input"
                          maxLength={CAPTION_MAX}
                          value={captionDraft}
                          placeholder="한 줄 메모"
                          onChange={(event) => setCaptionDraft(event.target.value)}
                          onClick={(event) => event.stopPropagation()}
                        />
                        <button type="submit" className="btn-icon sm" aria-label="한 줄 저장">
                          <IconCheck />
                        </button>
                        <button
                          type="button"
                          className="btn-icon sm"
                          aria-label="취소"
                          onClick={() => setEditingId(null)}
                        >
                          <IconClose />
                        </button>
                      </form>
                    ) : (
                      <button
                        type="button"
                        className={`caption-line ${card.caption ? '' : 'muted'}`}
                        onClick={(event) => {
                          event.stopPropagation()
                          if (filled && distance === 0) startEditCaption(card)
                          else handleCardClick(index, card)
                        }}
                      >
                        {card.caption || (filled ? '한 줄을 남겨 보세요' : '빈 칸')}
                      </button>
                    )}
                  </div>
                </article>
              )
            })}
          </div>

          <button
            type="button"
            className="btn-icon gallery-arrow next"
            onPointerDown={(event) => event.stopPropagation()}
            onClick={() => go(1)}
            aria-label="다음 사진"
            disabled={centerIndex === cards.length - 1}
          >
            ›
          </button>
        </div>

        <div className="gallery-dots" role="tablist" aria-label="사진 위치">
          {cards.map((card, index) => (
            <button
              type="button"
              key={card.id}
              className={`gallery-dot ${index === centerIndex ? 'active' : ''}`}
              onClick={() => setCenterIndex(index)}
              aria-label={`${index + 1}번째 칸`}
            />
          ))}
        </div>

        <p className="gallery-hint caption">
          {isFilled(centered)
            ? centered.caption || '아이콘으로 사진을 바꾸고, 한 줄을 남길 수 있습니다.'
            : ''}
        </p>
      </div>

      {lightboxPhoto && (
        <div className="lightbox" role="dialog" aria-modal="true">
          <button type="button" className="btn-icon lightbox-close" onClick={() => setActiveIndex(null)} aria-label="닫기">
            <IconClose />
          </button>
          {filledPhotos.length > 1 && (
            <>
              <button type="button" className="btn-icon lightbox-nav prev" onClick={() => moveLightbox(-1)} aria-label="이전">
                ‹
              </button>
              <button type="button" className="btn-icon lightbox-nav next" onClick={() => moveLightbox(1)} aria-label="다음">
                ›
              </button>
            </>
          )}
          <img src={lightboxPhoto.src} alt={lightboxPhoto.caption || '확대 사진'} />
          <div className="lightbox-caption">
            <form
              className="caption-edit lightbox-edit"
              onSubmit={(event) => {
                event.preventDefault()
                saveCaption(lightboxPhoto.id)
              }}
            >
              <input
                className="caption-input"
                maxLength={CAPTION_MAX}
                value={captionDraft}
                placeholder="한 줄 메모"
                onChange={(event) => setCaptionDraft(event.target.value)}
              />
              <button
                type="button"
                className="btn-icon sm on-dark"
                aria-label="사진 바꾸기"
                onClick={() => openPicker({ type: 'replace', id: lightboxPhoto.id })}
              >
                <IconReplace />
              </button>
              <button type="submit" className="btn-icon sm on-dark" aria-label="한 줄 저장">
                <IconCheck />
              </button>
              <button
                type="button"
                className="btn-icon sm on-dark"
                aria-label="사진 삭제"
                onClick={() => removeCard(lightboxPhoto.id)}
              >
                <IconTrash />
              </button>
            </form>
          </div>
        </div>
      )}
    </section>
  )
}
