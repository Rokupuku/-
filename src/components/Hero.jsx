import { useRef } from 'react'
import { usePersistentState } from '../hooks/usePersistentState.js'
import { fileToDataUrl } from '../lib/store.js'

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
        <button
          type="button"
          className="hero-empty"
          aria-label="구급차 사진 올리기"
          onClick={() => inputRef.current?.click()}
        />
      )}

      <div className="hero-content">
        <h1 className="hero-display">응급실</h1>
        <p className="lead-airy">함께하는 자리에 오신 것을 환영합니다.</p>
        {!photo && (
          <p className="caption" style={{ color: '#cccccc', marginBottom: 8 }}>
            위 빈 칸에 구급차 사진을 올리면 배경이 흐릿하게 깔립니다.
          </p>
        )}
        <div className="cta-row">
          {!photo && (
            <button type="button" className="btn-store" onClick={() => inputRef.current?.click()}>
              배경 사진 올리기
            </button>
          )}
          <a className="btn-primary" href="#gallery">
            갤러리 보기
          </a>
          <a className="btn-secondary" href="#calendar" style={{ color: '#2997ff', borderColor: '#2997ff' }}>
            일정 확인
          </a>
        </div>
      </div>

      {photo && (
        <div className="hero-change">
          <button type="button" className="btn-icon on-dark" onClick={() => inputRef.current?.click()} aria-label="배경 사진 바꾸기">
            +
          </button>
        </div>
      )}
    </section>
  )
}
