import { useEffect, useRef, useState } from 'react'
import { motion } from 'framer-motion'
import Carousel from './Carousel'
import HangingImages from './HangingImages'
import './App.css'

// Reusable animation variants that run every time elements enter the viewport
const fadeUpVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0 },
}

const slideVariants = {
  hidden: (custom) => ({ opacity: 0, x: custom?.isLeft ? -30 : 30 }),
  visible: (custom) => ({
    opacity: 1,
    x: 0,
    transition: { duration: 0.55, delay: custom?.delay ?? 0 },
  }),
}

// Mantine Core components from UMD (loaded via CDN in index.html)
const MantineCore = (typeof window !== 'undefined' && window.MantineCore) || null
const MC_Paper = MantineCore && MantineCore.Paper
const MC_Image = MantineCore && MantineCore.Image
const MC_Title = MantineCore && MantineCore.Title
const MC_Text = MantineCore && MantineCore.Text
const MC_ThemeIcon = MantineCore && MantineCore.ThemeIcon

function App() {
  const [isDark, setIsDark] = useState(() => {
    // Check localStorage first, then default to dark mode
    try {
      const saved = localStorage.getItem('color-scheme')
      return saved ? saved === 'dark' : true
    } catch {
      return true // Default to dark mode
    }
  })
  
  // Scroll-scrubbed bouquet scatter
  const bouquetRef = useRef(null)
  const overlayRef = useRef(null)
  const overlayAnchorRef = useRef(null)
  const anchorRef = useRef(null)
  const vectorsRef = useRef(new Map())
  const originalsRef = useRef(new Map())
  const rafRef = useRef(0)
  const anchorStartRef = useRef(0)

  useEffect(() => {
    const container = bouquetRef.current
    const overlayAnchor = overlayAnchorRef.current
    const anchorEl = anchorRef.current
    if (!container || !overlayAnchor || !anchorEl) return

    const computeVectors = () => {
      const rect = container.getBoundingClientRect()
      const centerX = rect.left + rect.width / 2 + window.scrollX
      const centerY = rect.top + rect.height / 2 + window.scrollY
      // Start scattering slightly before leaving the section to avoid late motion
      // Trigger when the section bottom reaches ~60% viewport height
      const anchorRect = anchorEl.getBoundingClientRect()
      anchorStartRef.current = anchorRect.top + window.scrollY + anchorRect.height - window.innerHeight * 0.4
      const imgs = container.querySelectorAll('img')
      vectorsRef.current.clear()
      const halfWidth = Math.max(1, rect.width / 2)
      const hashString = (str) => {
        let h = 0
        for (let i = 0; i < str.length; i++) {
          h = (h * 31 + str.charCodeAt(i)) >>> 0
        }
        return h
      }
      imgs.forEach((el) => {
        const er = el.getBoundingClientRect()
        const ex = er.left + er.width / 2 + window.scrollX
        const ey = er.top + er.height / 2 + window.scrollY
        // Horizontal drift based on relative x position and a stable pseudo-random
        const id = (el.getAttribute('src') || '') + '|' + (el.getAttribute('alt') || '')
        const rnd = (hashString(id) % 1000) / 1000 // 0..1 stable
        const group = hashString(id) % 3 // 0:left, 1:center, 2:right
        const speed = 0.75 + rnd * 0.75 // 0.75..1.5
        vectorsRef.current.set(el, { group, speed, rnd })
        if (!originalsRef.current.has(el)) {
          const original = el.style.transform || ''
          originalsRef.current.set(el, original)
        }
        el.style.willChange = 'transform'
      })
    }

    const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v)
    let ticking = false

    const update = () => {
      ticking = false
      // Start scattering only once the page scroll passes the bouquet section bottom
      const scrollY = window.scrollY
      const base = anchorStartRef.current || 0
      const rel = Math.max(0, scrollY - base)
      // Always align overlay with the real anchor box (no jumps)
      const ar = anchorEl.getBoundingClientRect()
      const overlayTop = Math.round(ar.top)
      const overlayLeft = Math.round(ar.left)
      overlayAnchor.style.transform = `translate(${overlayLeft}px, ${overlayTop}px)`
      overlayAnchor.style.width = `${Math.round(ar.width)}px`
      overlayAnchor.style.height = `${Math.round(ar.height)}px`
      const viewportW = window.innerWidth
      const viewportH = window.innerHeight
      const sidewaysMax = Math.max(20, Math.round(viewportW * 0.06))
      // While scattering, only allow modest hover around center
      const lateralProgress = clamp01(rel / 600)
      const dropPerPx = 0.4
      // Smoothly shift bouquet toward viewport center as scattering begins
      const bouquetCenterX = ar.left + ar.width / 2
      const bouquetCenterY = ar.top + ar.height / 2
      const centerX = viewportW / 2
      const centerY = viewportH / 2
      const anchorLerp = clamp01(rel / 400)
      const shiftX = (centerX - bouquetCenterX) * anchorLerp
      const shiftY = (centerY - bouquetCenterY) * anchorLerp
      // Scale down pieces as they scatter (min 0.4x, max 1.0x)
      const scaleProgress = clamp01(rel / 800)
      const scale = 1.0 - (scaleProgress * 0.6)

      vectorsRef.current.forEach(({ group, speed, rnd }, el) => {
        const original = originalsRef.current.get(el) || ''
        // Target clusters: left, center, right
        const clusterX = group === 0 ? -1 : group === 2 ? 1 : 0
        const baseDx = clusterX * (viewportW * 0.18)
        const jitter = (rnd - 0.5) * viewportW * 0.02
        const rawDx = (baseDx + jitter) * lateralProgress
        const rawDy = speed * dropPerPx * rel
        // Soft clamp to keep pieces hovering around center area
        const hoverXMax = Math.max(60, Math.round(viewportW * 0.22))
        const hoverYMax = Math.max(60, Math.round(viewportH * 0.22))
        const dx = Math.max(-hoverXMax, Math.min(rawDx, hoverXMax))
        const dy = Math.max(0, Math.min(rawDy, hoverYMax))
        // Apply original first, then translate and scale
        el.style.transform = `${original} translate(${shiftX + dx}px, ${shiftY + dy}px) scale(${scale})`
      })
    }

    const onScroll = () => {
      if (!ticking) {
        ticking = true
        rafRef.current = requestAnimationFrame(update)
      }
    }
    const onResize = () => {
      computeVectors()
      onScroll()
    }

    computeVectors()
    // Recompute vectors once late-loading images finish
    container.querySelectorAll('img').forEach((img) => {
      if (!img.complete) {
        img.addEventListener('load', onResize, { once: true })
      }
    })
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onResize)

    return () => {
      cancelAnimationFrame(rafRef.current)
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onResize)
      // Restore transforms
      originalsRef.current.forEach((original, el) => {
        if (el && el.style) el.style.transform = original
      })
    }
  }, [])
  
  useEffect(() => {
    const root = document.documentElement
    // Set initial theme to dark mode
    root.classList.add('dark')
    root.setAttribute('data-mantine-color-scheme', 'dark')
    try { localStorage.setItem('color-scheme', 'dark') } catch {}
    setIsDark(true)
  }, [])
  return (
    <div className="min-h-screen text-gray-900 dark:text-gray-100">

      {/* Hero Section */}
      <section className="relative overflow-hidden bg-black">
        <div className="max-w-7xl mx-auto px-6 py-16 md:py-20">
          {/* Video in Front - Maximized and optimized for quality */}
          <div className="relative z-20 flex items-center justify-center mb-8">
            <div className="w-full max-w-6xl">
              <video
                autoPlay
                loop
                muted
                playsInline
                preload="auto"
                className="w-full h-auto rounded-2xl"
                style={{ 
                  maxHeight: '70vh',
                  boxShadow: '0 0 60px rgba(0, 0, 0, 0.9), 0 0 120px rgba(0, 0, 0, 0.7), 0 0 180px rgba(0, 0, 0, 0.5), 0 8px 32px rgba(0, 0, 0, 0.8)'
                }}
                onLoadStart={() => console.log('Video loading started')}
                onCanPlay={() => console.log('Video can play')}
                onError={(e) => console.error('Video error:', e)}
              >
                <source src="/assets/herovideo.mp4" type="video/mp4" />
                <source src="/herovideo.mp4" type="video/mp4" />
                Your browser does not support the video tag.
              </video>
            </div>
          </div>
        </div>
      </section>

      {/* Roadmap Section */}
      <section id="roadmap" className="relative">

        <div className="max-w-7xl mx-auto px-6 py-20 relative z-10">
          {/* Section Header with SVG */}
          <div className="text-center mb-20">
            <div className="w-full max-w-4xl mx-auto">
              {/* Anchor box in the normal flow; fixed overlay mirrors this box */}
              <div ref={anchorRef} className="relative w-full max-w-5xl mx-auto overflow-visible" style={{ position: 'relative', height: '500px' }}>
                {/* Fixed overlay that stays on top of all sections */}
                <div ref={overlayRef} style={{ position: 'fixed', top: 0, left: 0, width: '100%', height: '100%', pointerEvents: 'none', zIndex: 9999, overflow: 'visible' }}>
                  <div ref={overlayAnchorRef} style={{ position: 'absolute' }}>
                    <div ref={bouquetRef} className="relative h-[500px] flex items-center justify-center overflow-visible">
                  
                  {/* Red leaves - extending from upper and left parts */}
                  <img
                    src="/Bouquet/RedLeaf.svg"
                    alt="Red leaf upper left extending"
                    className="absolute w-48 h-48 object-contain opacity-90"
                    style={{ top: '50%', left: '6%', transform: 'rotate(-140deg)', zIndex: 1 }}
                    loading="eager"
                  />
                  <img
                    src="/Bouquet/RedLeaf2.svg"
                    alt="Red leaf upper middle extending"
                    className="absolute w-48 h-48 object-contain opacity-90"
                    style={{ top: '20%', left: '65%', transform: 'rotate(15deg)', zIndex: 1 }}
                    loading="eager"
                  />
                  <img
                    src="/Bouquet/RedLeaf3.svg"
                    alt="Red leaf upper right extending"
                    className="absolute w-48 h-48 object-contain opacity-90"
                    style={{ top: '-10%', right: '35%', transform: 'rotate(-25deg)', zIndex: 1 }}
                    loading="eager"
                  />
                  
                  {/* Violet petals - scattered as background elements */}
                  <img
                    src="/Bouquet/VioletPetal.svg"
                    alt="Violet petal left"
                    className="absolute w-10 h-10 object-contain"
                    style={{ top: '25%', left: '15%', transform: 'rotate(15deg)', zIndex: 1 }}
                    loading="eager"
                  />
                  <img
                    src="/Bouquet/VioletPetal2.svg"
                    alt="Violet petal right"
                    className="absolute w-10 h-10 object-contain"
                    style={{ top: '20%', right: '20%', transform: 'rotate(-30deg)', zIndex: 1 }}
                    loading="eager"
                  />
                  <img
                    src="/Bouquet/VioletPetal3.svg"
                    alt="Violet petal bottom"
                    className="absolute w-8 h-8 object-contain"
                    style={{ bottom: '5%', right: '40%', transform: 'rotate(60deg)', zIndex: 1 }}
                    loading="eager"
                  />
                  <img
                    src="/Bouquet/VioletPetal4.svg"
                    alt="Violet petal bottom"
                    className="absolute w-32 h-32 object-contain"
                    style={{ bottom: '22%', right: '28%', transform: 'rotate(140deg)', zIndex: 1 }}
                    loading="eager"
                  />
                  <img
                    src="/Bouquet/VioletPetal5.svg"
                    alt="Violet petal bottom"
                    className="absolute w-32 h-32 object-contain"
                    style={{ bottom: '15%', right: '40%', transform: 'rotate(-30deg)', zIndex: 1 }}
                    loading="eager"
                  />
                  
                  {/* Brown petals - branching elements */}
                  <img
                    src="/Bouquet/BrownPetal.svg"
                    alt="Brown branch left"
                    className="absolute w-40 h-40 object-contain"
                    style={{ bottom: '35%', left: '15%', transform: 'rotate(280deg)', zIndex: 2 }}
                    loading="eager"
                  />
                  <img
                    src="/Bouquet/BrownPetal2.svg"
                    alt="Brown branch right"
                    className="absolute w-12 h-12 object-contain"
                    style={{ bottom: '35%', right: '15%', transform: 'rotate(90deg)', zIndex: 2 }}
                    loading="eager"
                  />
                  <img
                    src="/Bouquet/BrownPetal3.svg"
                    alt="Brown branch top"
                    className="absolute w-18 h-18 object-contain"
                    style={{ top: '10%', left: '45%', transform: 'rotate(5deg)', zIndex: 2 }}
                    loading="eager"
                  />
                  

                  
                  {/* Blue flower - below left of gold */}
                  <img
                    src="/Bouquet/BlueFlower.svg"
                    alt="Blue flower below left of gold"
                    className="absolute w-40 h-40 object-contain"
                    style={{ top: '47%', left: '25%', transform: 'rotate(-25deg)', zIndex: 3 }}
                    loading="eager"
                  />
                  
                  {/* Blue flower - to the right of the smaller one, moved further right */}
                  <img
                    src="/Bouquet/BlueFlower2.svg"
                    alt="Blue flower to the right"
                    className="absolute w-40 h-40 object-contain"
                    style={{ top: '48%', right: '30%', transform: 'rotate(20deg)', zIndex: 3 }}
                    loading="eager"
                  />
                  
                  {/* Gold flower - center of bouquet */}
                  <img
                    src="/Bouquet/CenterGold.svg"
                    alt="Gold flower center"
                    className="absolute w-44 h-44 object-contain"
                    style={{ top: '50%', left: '50%', transform: 'translate(-50%, -50%)', zIndex: 5 }}
                    loading="eager"
                  />
                  

                  
                  {/* Light blue flower - top, behind gold */}
                  <img
                    src="/Bouquet/LightBlueFlower.svg"
                    alt="Light blue flower top back"
                    className="absolute w-28 h-28 object-contain"
                    style={{ top: '22%', left: '50%', transform: 'translateX(-50%) rotate(15deg)', zIndex: 3 }}
                    loading="eager"
                  />
                  
                  {/* Light blue flower - below gold center, visible */}
                  <img
                    src="/Bouquet/LightBlueFlower2.svg"
                    alt="Light blue flower below gold"
                    className="absolute w-24 h-24 object-contain"
                    style={{ top: '60%', left: '42%', transform: 'rotate(-15deg)', zIndex: 3 }}
                    loading="eager"
                  />
                  
                  {/* Violet flower - top left, more visible */}
                  <img
                    src="/Bouquet/VioletFlower.svg"
                    alt="Violet flower top left"
                    className="absolute w-40 h-40 object-contain"
                    style={{ top: '25%', left: '25%', transform: 'rotate(-15deg)', zIndex: 4 }}
                    loading="eager"
                  />
                  
                  {/* Violet flower - top right, more visible */}
                  <img
                    src="/Bouquet/VioletFlower2.svg"
                    alt="Violet flower top right"
                    className="absolute w-36 h-36 object-contain"
                    style={{ top: '27%', right: '25%', transform: 'rotate(20deg)', zIndex: 4 }}
                    loading="eager"
                  />
                  
                  {/* Additional violet petals for detail */}
                  <img
                    src="/Bouquet/VioletPetal5.svg"
                    alt="Detail petal 2"
                    className="absolute w-8 h-8 object-contain"
                    style={{ top: '55%', right: '85%', transform: 'rotate(30deg)', zIndex: 2 }}
                    loading="eager"
                  />
                  <img
                    src="/Bouquet/VioletPetal6.svg"
                    alt="Detail petal 3"
                    className="absolute w-6 h-6 object-contain"
                    style={{ bottom: '45%', left: '60%', transform: 'rotate(30deg)', zIndex: 2 }}
                    loading="eager"
                  />
                  
                  {/* Additional brown petals for stems */}
                  <img
                    src="/Bouquet/BrownPetal4.svg"
                    alt="Stem detail left"
                    className="absolute w-40 h-40 object-contain"
                    style={{ bottom: '10%', left: '27%', transform: 'rotate(10deg)', zIndex: 2 }}
                    loading="eager"
                  />
                  <img
                    src="/Bouquet/BrownPetal5.svg"
                    alt="Stem detail right"
                    className="absolute w-14 h-14 object-contain"
                    style={{ bottom: '25%', right: '40%', transform: 'rotate(35deg)', zIndex: 2 }}
                    loading="eager"
                  />
                  
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Carousel Section */}
          <div className="mt-32 mb-20">
            <Carousel 
              items={[
                {
                  image: "/assets/herovideo.mp4",
                  title: "Interactive Video Experience",
                  description: "A dynamic video showcase with smooth animations and engaging content"
                },
                {
                  image: "/Bouquet/CenterGold.svg",
                  title: "Creative Design System",
                  description: "Beautiful floral elements and artistic compositions that bring life to digital spaces"
                },
                {
                  image: "/Bouquet/BlueFlower.svg",
                  title: "Modern Web Solutions",
                  description: "Cutting-edge web development with responsive design and smooth interactions"
                }
              ]}
              autoPlay={true}
              interval={4000}
            />
          </div>

          {/* Advanced Timeline Container */}
          <div className="relative">
            {/* Animated center line with particles */}
            <div className="hidden md:block absolute left-1/2 -translate-x-1/2 top-0 bottom-0 w-1">
              <motion.div
                className="w-full h-full bg-gradient-to-b from-indigo-400 via-purple-500 to-pink-500 rounded-full"
                initial={{ scaleY: 0 }}
                whileInView={{ scaleY: 1 }}
                viewport={{ once: false }}
                transition={{ duration: 2, ease: "easeOut" }}
              />
              

            </div>

            {/* Timeline Items with advanced animations */}
            {[
              { 
                title: '1. Discover', 
                text: 'Define goals, understand users, and explore the problem space.',
                icon: '🔍',
                color: 'from-blue-500 to-indigo-600',
                delay: 0.1
              },
              { 
                title: '2. Design', 
                text: 'Sketch flows, wireframe, and polish visuals for clarity and delight.',
                icon: '🎨',
                color: 'from-purple-500 to-pink-600',
                delay: 0.3
              },
              { 
                title: '3. Build', 
                text: 'Implement features with quality, tests, and accessibility in mind.',
                icon: '⚡',
                color: 'from-orange-500 to-red-600',
                delay: 0.5
              },
              { 
                title: '4. Launch', 
                text: 'Ship confidently, gather feedback, and iterate quickly.',
                icon: '🚀',
                color: 'from-green-500 to-teal-600',
                delay: 0.7
              },
            ].map((item, index) => (
              <motion.div
                key={index}
                className={`relative flex items-center mb-20 ${
                  index % 2 === 0 ? 'md:flex-row' : 'md:flex-row-reverse'
                }`}
                initial={{ 
                  opacity: 0, 
                  x: index % 2 === 0 ? -100 : 100,
                  y: 50,
                  rotateY: index % 2 === 0 ? -15 : 15
                }}
                whileInView={{ 
                  opacity: 1, 
                  x: 0, 
                  y: 0,
                  rotateY: 0
                }}
                viewport={{ once: false, amount: 0.3 }}
                transition={{
                  duration: 1.2,
                  delay: item.delay,
                  ease: [0.25, 0.46, 0.45, 0.94],
                  type: "spring",
                  stiffness: 80,
                  damping: 20
                }}
              >
                {/* Enhanced timeline dot with glow */}
                <div className="hidden md:block absolute left-1/2 -translate-x-1/2 w-8 h-8 z-20">
                  <motion.div
                    className="w-full h-full bg-gradient-to-r from-indigo-500 to-purple-600 rounded-full border-4 border-black shadow-2xl"
                    initial={{ scale: 0, rotate: 0 }}
                    whileInView={{ scale: 1, rotate: 360 }}
                    viewport={{ once: false }}
                    transition={{
                      duration: 1,
                      delay: item.delay + 0.3,
                      type: "spring",
                      stiffness: 200,
                      damping: 15
                    }}
                    whileHover={{
                      scale: 1.3,
                      rotate: 180
                    }}
                  />
                  <motion.div
                    className="absolute inset-0 w-full h-full bg-gradient-to-r from-indigo-400 to-purple-500 rounded-full blur-xl opacity-50"
                    animate={{
                      scale: [1, 1.5, 1],
                      opacity: [0.5, 0.8, 0.5]
                    }}
                    transition={{
                      duration: 2,
                      repeat: Infinity,
                      ease: "easeInOut",
                      delay: item.delay
                    }}
                  />
                </div>

                {/* Content Card with 3D effects */}
                <div className={`w-full md:w-[45%] ${index % 2 === 0 ? 'md:pr-20' : 'md:pl-20'}`}>
                  <motion.div
                    className="group relative"
                    whileHover={{
                      y: -10,
                      transition: { duration: 0.3, ease: "easeOut" }
                    }}
                  >
                    {/* Card with 3D perspective */}
                    <motion.div
                      className="relative bg-black/80 backdrop-blur-sm rounded-2xl p-8 shadow-2xl border border-gray-800/50 overflow-hidden"
                      whileHover={{
                        rotateY: index % 2 === 0 ? 5 : -5,
                        rotateX: 5,
                        scale: 1.02
                      }}
                      transition={{
                        duration: 0.4,
                        ease: "easeOut"
                      }}
                      style={{
                        transformStyle: "preserve-3d",
                        perspective: "1000px"
                      }}
                    >
                      {/* Animated background gradient */}
                      <motion.div
                        className="absolute inset-0 bg-gradient-to-br opacity-20"
                        style={{
                          background: `linear-gradient(135deg, ${item.color.includes('from-') ? item.color.split(' ')[0].replace('from-', '') : 'indigo'}-500, ${item.color.includes('to-') ? item.color.split(' ')[1].replace('to-', '') : 'purple'}-600)`
                        }}
                        initial={{ opacity: 0 }}
                        whileInView={{ opacity: 0.2 }}
                        viewport={{ once: false }}
                        transition={{ duration: 1, delay: item.delay + 0.5 }}
                      />
                      
                                             {/* Image holder with floating animation */}
                       <motion.div
                         className="w-full h-64 bg-gradient-to-br from-gray-800 to-gray-900 rounded-xl flex items-center justify-center border border-gray-700/50 overflow-hidden"
                         initial={{ opacity: 0, y: 20 }}
                         whileInView={{ opacity: 1, y: 0 }}
                         viewport={{ once: false }}
                         transition={{ duration: 0.8, delay: item.delay + 0.6 }}
                         whileHover={{
                           scale: 1.02,
                           transition: { duration: 0.3 }
                         }}
                       >
                         <div className="text-center">
                           <motion.div
                             className="w-16 h-16 bg-gradient-to-r from-indigo-500 to-purple-600 rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-lg"
                             whileHover={{
                               scale: 1.1,
                               rotate: 5
                             }}
                             animate={{
                               y: [0, -5, 0],
                               rotate: [0, 2, 0]
                             }}
                             transition={{
                               duration: 3,
                               repeat: Infinity,
                               ease: "easeInOut",
                               delay: item.delay
                             }}
                           >
                             <span className="text-2xl">{item.icon}</span>
                           </motion.div>
                           <span className="text-gray-400 text-sm font-medium">Image placeholder</span>
                         </div>
                       </motion.div>
                    </motion.div>

                    {/* Floating shadow effect */}
                    <motion.div
                      className="absolute -inset-4 bg-gradient-to-r from-indigo-500/20 via-purple-500/20 to-pink-500/20 rounded-2xl blur-2xl -z-10 opacity-0 group-hover:opacity-100"
                      transition={{ duration: 0.3 }}
                    />
                  </motion.div>
                </div>
              </motion.div>
            ))}
          </div>

          {/* Hanging Images Section */}
          <HangingImages />

          {/* Footer with Mantine example (if CDN is present) */}
          <section className="py-12 bg-black">
            <div className="max-w-7xl mx-auto px-6">
              <div id="mantine-footer" className="text-center text-gray-400">
                © {new Date().getFullYear()} Kikim. All rights reserved.
              </div>
            </div>
          </section>
        </div>
      </section>
    </div>
  )
}

export default App
