import { useEffect, useMemo, useRef, useState } from 'react'
import { usePersistentState } from '../hooks/usePersistentState.js'
import { fileToDataUrl } from '../lib/store.js'
import { IconCaption, IconCheck, IconClose, IconPlus, IconReplace, IconTrash } from './Icons.jsx'

const EMPTY_SLOTS = 5
const CARD_GAP = 196
const CAPTION_MAX = 40

export default function Gallery() {
  const [photos, setPhotos] = usePersistentState('gallery-photos', [])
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

  const slots = useMemo(() => {
    const filled = photos.slice()
    const empties = Math.max(EMPTY_SLOTS - filled.length, 1)
    return [...filled, ...Array.from({ length: empties }, () => null)]
  }, [photos])

  const filledPhotos = photos
  const lightboxPhoto = activeIndex != null ? filledPhotos[activeIndex] : null
  const centered = slots[centerIndex]

  useEffect(() => {
    setCenterIndex((index) => Math.min(index, Math.max(0, slots.length - 1)))
  }, [slots.length])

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
  }, [slots.length])

  useEffect(() => {
    if (editingId) captionInputRef.current?.focus()
  }, [editingId])

  function go(step) {
    setCenterIndex((index) => Math.min(slots.length - 1, Math.max(0, index + step)))
    setEditingId(null)
  }

  function openPicker(action) {
    pendingAction.current = action
    slotInputRef.current?.click()
  }

  async function handleFile(event) {
    const file = event.target.files?.[0]
    if (!file) return
    const src = await fileToDataUrl(file, 1400, 0.82)
    const action = pendingAction.current

    if (action?.type === 'replace' && action.id) {
      setPhotos((current) =>
        current.map((photo) => (photo.id === action.id ? { ...photo, src } : photo)),
      )
    } else {
      const next = {
        id: crypto.randomUUID(),
        src,
        caption: '',
        createdAt: new Date().toISOString(),
      }
      const targetSlot = action?.slotIndex
      setPhotos((current) => {
        if (targetSlot != null && targetSlot < current.length) {
          const copy = current.slice()
          copy[targetSlot] = next
          return copy
        }
        return [...current, next]
      })
      setCenterIndex(targetSlot ?? photos.length)
    }

    pendingAction.current = null
    event.target.value = ''
  }

  function removePhoto(id) {
    setPhotos((current) => current.filter((photo) => photo.id !== id))
    setActiveIndex(null)
    setEditingId(null)
  }

  function startEditCaption(photo) {
    setEditingId(photo.id)
    setCaptionDraft(photo.caption ?? '')
  }

  function saveCaption(id = editingId) {
    if (!id) return
    const nextCaption = captionDraft.trim()
    setPhotos((current) =>
      current.map((photo) => (photo.id === id ? { ...photo, caption: nextCaption } : photo)),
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

  function handleCardClick(index, photo) {
    if (index !== centerIndex) {
      setCenterIndex(index)
      setEditingId(null)
      return
    }
    if (photo) {
      openLightbox(photos.findIndex((item) => item.id === photo.id))
      return
    }
    openPicker({ type: 'add', slotIndex: index })
  }

  function onPointerDown(event) {
    dragStart.current = event.clientX
    event.currentTarget.setPointerCapture?.(event.pointerId)
  }

  function onPointerUp(event) {
    if (dragStart.current == null) return
    const delta = event.clientX - dragStart.current
    if (delta > 48) go(-1)
    if (delta < -48) go(1)
    dragStart.current = null
  }

  return (
    <section className="section gallery-section" id="gallery">
      <div className="section-inner gallery-inner">
        <div className="section-head split">
          <div>
            <p className="eyebrow">Photos</p>
            <h2 className="display-lg">갤러리</h2>
            <p>추억을 남기고, 공유해보세요.</p>
          </div>
          <button
            type="button"
            className="btn-icon"
            onClick={() => openPicker({ type: 'add', slotIndex: slots.length - 1 })}
            aria-label="사진 올리기"
          >
            <IconPlus />
          </button>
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
          <button type="button" className="btn-icon gallery-arrow prev" onClick={() => go(-1)} aria-label="이전 사진" disabled={centerIndex === 0}>
            ‹
          </button>

          <div className="gallery-track">
            {slots.map((photo, index) => {
              const offset = index - centerIndex
              const distance = Math.abs(offset)
              const blur = Math.min(distance * 4.2, 14)
              const scale = Math.max(0.78, 1 - distance * 0.09)
              const opacity = Math.max(0.32, 1 - distance * 0.22)
              const isEditing = photo && editingId === photo.id && activeIndex == null
              return (
                <article
                  className={`photo-card ${distance === 0 ? 'is-center' : ''}`}
                  key={photo?.id ?? `empty-${index}`}
                  style={{
                    '--x': `${offset * CARD_GAP}px`,
                    '--scale': scale,
                    '--blur': `${blur}px`,
                    '--opacity': opacity,
                    '--z': 20 - distance,
                  }}
                >
                  <button
                    type="button"
                    className="photo-hit"
                    onClick={() => handleCardClick(index, photo)}
                  >
                    <div className="photo-frame">
                      {photo ? (
                        <img src={photo.src} alt={photo.caption || '업로드한 사진'} />
                      ) : (
                        <span className="empty-slot compact">
                          <IconPlus size={22} />
                        </span>
                      )}
                    </div>
                  </button>

                  {photo && distance === 0 && (
                    <div className="card-actions" onPointerDown={(event) => event.stopPropagation()}>
                      <button
                        type="button"
                        className="btn-icon sm"
                        aria-label="사진 바꾸기"
                        onClick={(event) => {
                          event.stopPropagation()
                          openPicker({ type: 'replace', id: photo.id })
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
                          startEditCaption(photo)
                        }}
                      >
                        <IconCaption />
                      </button>
                      <button
                        type="button"
                        className="btn-icon sm"
                        aria-label="사진 삭제"
                        onClick={(event) => {
                          event.stopPropagation()
                          removePhoto(photo.id)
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
                          saveCaption(photo.id)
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
                        className={`caption-line ${photo?.caption ? '' : 'muted'}`}
                        onClick={(event) => {
                          event.stopPropagation()
                          if (photo && distance === 0) startEditCaption(photo)
                          else handleCardClick(index, photo)
                        }}
                      >
                        {photo?.caption || (photo ? '한 줄을 남겨 보세요' : '빈 칸')}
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
            onClick={() => go(1)}
            aria-label="다음 사진"
            disabled={centerIndex === slots.length - 1}
          >
            ›
          </button>
        </div>

        <div className="gallery-dots" role="tablist" aria-label="사진 위치">
          {slots.map((photo, index) => (
            <button
              type="button"
              key={photo?.id ?? `dot-${index}`}
              className={`gallery-dot ${index === centerIndex ? 'active' : ''}`}
              onClick={() => setCenterIndex(index)}
              aria-label={`${index + 1}번째 칸`}
            />
          ))}
        </div>

        <p className="gallery-hint caption">
          {centered
            ? centered.caption || '아이콘으로 사진을 바꾸고, 한 줄을 남길 수 있습니다.'
            : '빈 칸을 가운데로 두고 사진을 올려 주세요.'}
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
                onClick={() => removePhoto(lightboxPhoto.id)}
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
