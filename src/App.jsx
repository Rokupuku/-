import GlobalNav from './components/GlobalNav.jsx'
import Hero from './components/Hero.jsx'
import Gallery from './components/Gallery.jsx'
import Calendar from './components/Calendar.jsx'
import Footer from './components/Footer.jsx'

export default function App() {
  return (
    <>
      <GlobalNav />
      <main>
        <Hero />
        <Gallery />
        <Calendar />
      </main>
      <Footer />
    </>
  )
}
