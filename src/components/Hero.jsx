import { useRef } from 'react'
import { usePersistentState } from '../hooks/usePersistentState.js'
import { fileToDataUrl } from '../lib/store.js'
import { IconPlus, IconReplace, IconTrash } from './Icons.jsx'

export default function Hero() {
  const [photo, setPhoto] = usePersistentState('hero-photo', '')
  const inputRef = useRef(null)

  async function handleFile(event) {
    const file = event.target.files?.[0]
    if (!file) return
    const dataUrl = await fileToDataUrl(file, 1920, 0.8)
    setPhoto(dataUrl)
    event.target.value = ''
  }

  return (
    <section className="hero" id="home">
      <input
        ref={inputRef}
        className="sr-only"
        type="file"
        accept="image/*"
        onChange={handleFile}
      />

      {photo ? (
        <img className="hero-photo" src={photo} alt="" />
      ) : (
        <div className="hero-empty" aria-hidden="true" />
      )}

      <div className="hero-edit">
        <button
          type="button"
          className="btn-icon on-dark"
          aria-label={photo ? '배경 사진 바꾸기' : '배경 사진 올리기'}
          onClick={(event) => {
            event.stopPropagation()
            inputRef.current?.click()
          }}
        >
          {photo ? <IconReplace /> : <IconPlus />}
        </button>
        {photo && (
          <button
            type="button"
            className="btn-icon on-dark"
            aria-label="배경 사진 삭제"
            onClick={(event) => {
              event.stopPropagation()
              setPhoto('')
            }}
          >
            <IconTrash />
          </button>
        )}
      </div>

      <div className="hero-content">
        <h1 className="hero-display">응급실</h1>
        <hr />
        {!photo && (
          <p className="caption" style={{ color: '#cccccc', marginBottom: 8 }}>
            
          </p>
        )}
        <div className="cta-row">
          <a className="btn-primary" href="#gallery">
            갤러리 보기
          </a>
          <a className="btn-secondary" href="#calendar">
            일정 확인
          </a>
        </div>
      </div>
    </section>
  )
}
