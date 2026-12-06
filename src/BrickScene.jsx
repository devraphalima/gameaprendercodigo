import { useEffect, useRef } from 'react'
import * as THREE from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { codePieces } from './courseData'

function clearGroup(group) {
  while (group.children.length) {
    const child = group.children.pop()
    child.traverse((object) => {
      object.geometry?.dispose()
      if (Array.isArray(object.material)) object.material.forEach((material) => material.dispose())
      else object.material?.dispose()
    })
  }
}

function createBrick(index, block, selected) {
  const definition = codePieces.find((piece) => piece.type === block.type)
  const group = new THREE.Group()
  group.userData.index = index

  const shape = new THREE.Shape()
  const width = 1.55
  const height = 0.64
  const radius = 0.1
  shape.moveTo(-width / 2 + radius, -height / 2)
  shape.lineTo(width / 2 - radius, -height / 2)
  shape.quadraticCurveTo(width / 2, -height / 2, width / 2, -height / 2 + radius)
  shape.lineTo(width / 2, height / 2 - radius)
  shape.quadraticCurveTo(width / 2, height / 2, width / 2 - radius, height / 2)
  shape.lineTo(-width / 2 + radius, height / 2)
  shape.quadraticCurveTo(-width / 2, height / 2, -width / 2, height / 2 - radius)
  shape.lineTo(-width / 2, -height / 2 + radius)
  shape.quadraticCurveTo(-width / 2, -height / 2, -width / 2 + radius, -height / 2)

  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth: 0.86,
    bevelEnabled: true,
    bevelSegments: 3,
    bevelSize: 0.045,
    bevelThickness: 0.035,
    curveSegments: 6,
  })
  geometry.center()
  const material = new THREE.MeshStandardMaterial({
    color: definition?.color ?? '#58b894',
    emissive: selected ? '#ffffff' : '#000000',
    emissiveIntensity: selected ? 0.14 : 0,
    roughness: 0.38,
  })
  const body = new THREE.Mesh(geometry, material)
  body.castShadow = true
  body.receiveShadow = true
  group.add(body)

  const studGeometry = new THREE.CylinderGeometry(0.13, 0.15, 0.12, 20)
  const studMaterial = material.clone()
  for (const x of [-0.39, 0, 0.39]) {
    const stud = new THREE.Mesh(studGeometry, studMaterial)
    stud.position.set(x, 0.38, 0)
    stud.castShadow = true
    group.add(stud)
  }

  const column = index % 3
  const row = Math.floor(index / 3)
  group.position.set((column - 1) * 2.2, 0, row * 1.38)
  return group
}

export function BrickScene({ blocks, selectedIndex, onSelect }) {
  const hostRef = useRef(null)
  const sceneRef = useRef(null)
  const cameraRef = useRef(null)
  const rendererRef = useRef(null)
  const controlsRef = useRef(null)
  const piecesRef = useRef(null)
  const boardRef = useRef(null)
  const onSelectRef = useRef(onSelect)

  useEffect(() => {
    onSelectRef.current = onSelect
  }, [onSelect])

  useEffect(() => {
    const host = hostRef.current
    const scene = new THREE.Scene()
    scene.background = new THREE.Color('#e9efeb')
    scene.fog = new THREE.Fog('#e9efeb', 15, 34)

    const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 80)
    camera.position.set(7.5, 9.5, 10.5)
    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' })
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.8))
    renderer.shadowMap.enabled = true
    renderer.shadowMap.type = THREE.PCFShadowMap
    renderer.outputColorSpace = THREE.SRGBColorSpace
    renderer.toneMapping = THREE.ACESFilmicToneMapping
    renderer.toneMappingExposure = 1.15
    host.appendChild(renderer.domElement)

    scene.add(new THREE.HemisphereLight('#ffffff', '#b3c9bb', 2.1))
    const keyLight = new THREE.DirectionalLight('#fff8e9', 3.2)
    keyLight.position.set(-5, 10, 7)
    keyLight.castShadow = true
    keyLight.shadow.mapSize.set(1024, 1024)
    scene.add(keyLight)
    const fillLight = new THREE.DirectionalLight('#b7e5df', 1.1)
    fillLight.position.set(6, 4, -5)
    scene.add(fillLight)

    const board = new THREE.Group()
    const pieces = new THREE.Group()
    scene.add(board, pieces)
    const controls = new OrbitControls(camera, renderer.domElement)
    controls.enableDamping = true
    controls.dampingFactor = 0.06
    controls.minPolarAngle = 0.42
    controls.maxPolarAngle = 1.42
    controls.minDistance = 7
    controls.maxDistance = 22
    controls.target.set(0, 0, 0.3)

    sceneRef.current = scene
    cameraRef.current = camera
    rendererRef.current = renderer
    controlsRef.current = controls
    piecesRef.current = pieces
    boardRef.current = board

    const resize = () => {
      const width = host.clientWidth
      const height = host.clientHeight
      if (!width || !height) return
      camera.aspect = width / height
      camera.updateProjectionMatrix()
      renderer.setSize(width, height)
    }
    const observer = new ResizeObserver(resize)
    observer.observe(host)
    resize()

    const raycaster = new THREE.Raycaster()
    const pointer = new THREE.Vector2()
    const selectPiece = (event) => {
      const bounds = renderer.domElement.getBoundingClientRect()
      pointer.x = ((event.clientX - bounds.left) / bounds.width) * 2 - 1
      pointer.y = -((event.clientY - bounds.top) / bounds.height) * 2 + 1
      raycaster.setFromCamera(pointer, camera)
      const hit = raycaster.intersectObjects(pieces.children, true).find((item) => {
        let object = item.object
        while (object && object !== pieces) {
          if (Number.isInteger(object.userData.index)) return true
          object = object.parent
        }
        return false
      })
      let object = hit?.object
      while (object && object !== pieces && !Number.isInteger(object.userData.index)) object = object.parent
      onSelectRef.current(object && object !== pieces ? object.userData.index : null)
    }
    renderer.domElement.addEventListener('pointerdown', selectPiece)
    renderer.setAnimationLoop(() => {
      controls.update()
      renderer.render(scene, camera)
    })

    return () => {
      observer.disconnect()
      renderer.domElement.removeEventListener('pointerdown', selectPiece)
      renderer.setAnimationLoop(null)
      controls.dispose()
      clearGroup(board)
      clearGroup(pieces)
      renderer.dispose()
      renderer.domElement.remove()
      sceneRef.current = null
      cameraRef.current = null
      rendererRef.current = null
      controlsRef.current = null
      piecesRef.current = null
      boardRef.current = null
    }
  }, [])

  useEffect(() => {
    const board = boardRef.current
    const pieces = piecesRef.current
    const camera = cameraRef.current
    const controls = controlsRef.current
    if (!board || !pieces || !camera || !controls) return

    clearGroup(board)
    clearGroup(pieces)
    const rows = Math.max(2, Math.ceil(blocks.length / 3))
    const boardDepth = Math.max(5.2, rows * 1.45 + 1.8)
    const base = new THREE.Mesh(
      new THREE.BoxGeometry(8.7, 0.28, boardDepth),
      new THREE.MeshStandardMaterial({ color: '#c9d8cf', roughness: 0.8 }),
    )
    base.position.set(0, -0.5, (rows - 1) * 0.69)
    base.receiveShadow = true
    board.add(base)

    const grid = new THREE.GridHelper(8.7, 22, '#78a18b', '#a8bbae')
    grid.position.set(0, -0.35, (rows - 1) * 0.69)
    grid.material.transparent = true
    grid.material.opacity = 0.42
    board.add(grid)

    const shadow = new THREE.Mesh(
      new THREE.PlaneGeometry(200, 200),
      new THREE.ShadowMaterial({ opacity: 0.14 }),
    )
    shadow.rotation.x = -Math.PI / 2
    shadow.position.y = -0.66
    shadow.receiveShadow = true
    board.add(shadow)

    blocks.forEach((block, index) => {
      pieces.add(createBrick(index, block, index === selectedIndex))
    })

    const targetZ = Math.max(0, ((rows - 1) * 1.38) / 2)
    controls.target.set(0, 0, targetZ)
    camera.position.set(7.5, 9.5 + rows * 0.45, 10.5 + rows * 0.8)
    camera.lookAt(0, 0, targetZ)
    controls.update()
  }, [blocks, selectedIndex])

  return <div className="brick-scene" ref={hostRef} aria-label="Bancada 3D de montagem de algoritmos" />
}
