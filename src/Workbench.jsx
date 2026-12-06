import { lazy, Suspense, useState } from 'react'
import { codePieces, courseModules } from './courseData'
import { getBlockLayout, getNextLayout } from './brickLayout'
import { createBlock, generateC } from './freeBuilderModel'
import solutions from './data/solutions.json'
import './Workbench.css'

const BrickScene = lazy(() => import('./BrickScene').then(({ BrickScene: Scene }) => ({ default: Scene })))
const pieceGroups = ['Dados', 'Entrada', 'Decisão', 'Repetição', 'Saída']
const fieldLabels = {
  variable: 'Variável',
  variables: 'Variáveis',
  expression: 'Expressão',
  condition: 'Condição',
  text: 'Texto',
  initializer: 'Inicialização',
  update: 'Atualização',
  index: 'Índice',
  size: 'Quantidade de posições',
}
const variableTypes = ['int', 'float', 'double', 'char', 'string']

function BlockEditor({ block, onChange, layout }) {
  if (!block) {
    return <p className="property-empty">Selecione uma peça na bancada.</p>
  }

  const fields = {
    declare: ['variable'],
    'declare-array': ['variable', 'size'],
    read: ['variables'],
    assign: ['variable', 'expression'],
    'array-assign': ['variable', 'index', 'expression'],
    if: ['condition'],
    'else-if': ['condition'],
    while: ['condition'],
    for: ['initializer', 'condition', 'update'],
    switch: ['expression'],
    case: ['value'],
    'print-expression': ['expression'],
    'print-text': ['text'],
  }[block.type] ?? []
  const availableTypes = block.type === 'declare-array'
    ? variableTypes.filter((type) => type !== 'string')
    : variableTypes

  return (
    <div className="block-editor-fields">
      {layout && <p className="piece-position">Coluna {layout.column + 2} · fileira {layout.row + 1} · {layout.level ? `camada ${layout.level + 1}` : 'base'}</p>}
      {(block.type === 'declare' || block.type === 'declare-array') && (
        <label className="field-row">
          <span>Tipo</span>
          <select value={block.variableType} onChange={(event) => onChange('variableType', event.target.value)}>
            {availableTypes.map((type) => <option key={type} value={type}>{type}</option>)}
          </select>
        </label>
      )}
      {fields.map((field) => (
        <label className="field-row" key={field}>
          <span>{field === 'variable' && block.type === 'declare' ? 'Variáveis' : fieldLabels[field] ?? field}</span>
          {field === 'text' || field === 'expression' || field === 'condition' || field === 'initializer' || field === 'update'
            ? <textarea rows={field === 'text' ? 2 : 1} value={block[field] ?? ''} onChange={(event) => onChange(field, event.target.value)} />
            : <input placeholder={field === 'variable' && block.type === 'declare' ? 'ex.: a, b' : undefined} value={block[field] ?? ''} onChange={(event) => onChange(field, event.target.value)} />}
        </label>
      ))}
      {fields.length === 0 && <p className="property-empty">Peça estrutural</p>}
    </div>
  )
}

function App() {
  const [selectedModuleId, setSelectedModuleId] = useState(1)
  const [activeView, setActiveView] = useState('build')
  const [activeGroup, setActiveGroup] = useState('Dados')
  const [blocks, setBlocks] = useState([])
  const [selectedIndex, setSelectedIndex] = useState(null)
  const [search, setSearch] = useState('')
  const [selectedSolutionId, setSelectedSolutionId] = useState(null)
  const selectedModule = courseModules.find((module) => module.id === selectedModuleId) ?? courseModules[0]
  const moduleSolutions = solutions.filter((solution) => solution.module === selectedModuleId)
  const visibleSolutions = moduleSolutions.filter((solution) => (
    `${solution.exercise} ${solution.filename} ${solution.source}`.toLowerCase().includes(search.toLowerCase())
  ))
  const selectedSolution = visibleSolutions.find((solution) => solution.id === selectedSolutionId) ?? visibleSolutions[0]
  const selectedBlock = selectedIndex === null ? null : blocks[selectedIndex]
  const generated = generateC(blocks)
  const generatedCode = generated.lines.map((line) => line.text).join('\n')
  const activeCode = activeView === 'library' ? selectedSolution?.source : generatedCode

  const chooseModule = (moduleId) => {
    setSelectedModuleId(moduleId)
    setSelectedSolutionId(null)
  }

  const addPiece = (piece) => {
    const block = createBlock(piece.type)
    block.layout = getNextLayout(blocks)
    setBlocks((current) => [...current, block])
    setSelectedIndex(blocks.length)
  }

  const moveBlockOnBoard = (index, layout) => {
    setBlocks((current) => current.map((block, blockIndex) => (
      blockIndex === index ? { ...block, layout } : block
    )))
    setSelectedIndex(index)
  }

  const updateSelectedBlock = (field, value) => {
    setBlocks((current) => current.map((block, index) => (
      index === selectedIndex ? { ...block, [field]: value } : block
    )))
  }

  const removeSelectedBlock = () => {
    if (selectedIndex === null) return
    setBlocks((current) => current.filter((_, index) => index !== selectedIndex))
    setSelectedIndex(null)
  }

  const moveSelectedBlock = (direction) => {
    if (selectedIndex === null) return
    const targetIndex = selectedIndex + direction
    if (targetIndex < 0 || targetIndex >= blocks.length) return
    setBlocks((current) => {
      const next = [...current]
      ;[next[selectedIndex], next[targetIndex]] = [next[targetIndex], next[selectedIndex]]
      return next
    })
    setSelectedIndex(targetIndex)
  }

  return (
    <div className="app-shell">
      <header className="topbar">
        <a className="wordmark" href="#inicio" aria-label="Oficina C início">
          <span className="wordmark-icon">C</span>
          <span><strong>OFICINA</strong><small>DE ALGORITMOS</small></span>
        </a>
        <div className="topbar-title">
          <span>LABORATÓRIO DE PROGRAMAÇÃO</span>
          <strong>Algoritmos em peças</strong>
        </div>
        <div className="topbar-tools">
          <div className="archive-stat"><strong>{solutions.length}</strong><span>soluções</span></div>
          <nav className="view-switch" aria-label="Área de trabalho">
            <button type="button" className={activeView === 'build' ? 'active' : ''} onClick={() => setActiveView('build')}>Montagem</button>
            <button type="button" className={activeView === 'library' ? 'active' : ''} onClick={() => setActiveView('library')}>Repertório</button>
          </nav>
        </div>
      </header>

      <div className="app-layout">
        <aside className="course-sidebar">
          <div className="sidebar-heading">
            <span>TRILHA COMPLETA</span>
            <strong>14 módulos</strong>
          </div>
          <nav className="module-list" aria-label="Módulos do curso">
            {courseModules.map((module) => (
              <button
                type="button"
                key={module.id}
                className={`module-link${selectedModuleId === module.id ? ' active' : ''}`}
                style={{ '--module-accent': module.color }}
                onClick={() => chooseModule(module.id)}
                aria-current={selectedModuleId === module.id ? 'page' : undefined}
              >
                <span className="module-number">{String(module.id).padStart(2, '0')}</span>
                <span className="module-link-copy"><strong>{module.shortTitle}</strong><small>{module.solvedCount ? `${module.solvedCount} respostas` : 'sem respostas'}</small></span>
                <span className="module-indicator" />
              </button>
            ))}
          </nav>
          <div className="sidebar-foot"><span className="status-light" /> Acervo local conectado</div>
        </aside>

        <main className="main-workspace">
          <section className="course-intro">
            <div className="course-intro-copy">
              <span className="eyebrow" style={{ color: selectedModule.color }}>MÓDULO {String(selectedModule.id).padStart(2, '0')}</span>
              <h1>{selectedModule.title}</h1>
              <p>{selectedModule.description}</p>
            </div>
            <div className="topic-list" aria-label="Tópicos do módulo">
              {selectedModule.topics.map((topic) => <span className="topic-chip" key={topic}>{topic}</span>)}
            </div>
          </section>

          {activeView === 'build' ? (
            <>
              <section className="scene-section" aria-label="Montagem tridimensional">
                <div className="scene-toolbar">
                  <div className="scene-title"><span className="scene-dot" /><strong>Bancada 3D</strong><span className="scene-count">{blocks.length} {blocks.length === 1 ? 'peça' : 'peças'}</span></div>
                  <div className="scene-actions">
                    <button type="button" onClick={() => moveSelectedBlock(-1)} disabled={selectedIndex === null || selectedIndex === 0} aria-label="Mover peça para cima" title="Mover para cima">↑</button>
                    <button type="button" onClick={() => moveSelectedBlock(1)} disabled={selectedIndex === null || selectedIndex >= blocks.length - 1} aria-label="Mover peça para baixo" title="Mover para baixo">↓</button>
                    <button type="button" onClick={removeSelectedBlock} disabled={selectedIndex === null} aria-label="Remover peça selecionada" title="Remover peça">×</button>
                    <button type="button" className="clear-workspace" onClick={() => { setBlocks([]); setSelectedIndex(null) }} disabled={blocks.length === 0}>Limpar</button>
                  </div>
                </div>
                <div className="scene-stage">
                  <Suspense fallback={<div className="scene-loading" aria-label="Carregando bancada 3D" />}>
                    <BrickScene blocks={blocks} selectedIndex={selectedIndex} onSelect={setSelectedIndex} onMove={moveBlockOnBoard} />
                  </Suspense>
                  {blocks.length === 0 && <div className="scene-empty-mark"><span>+</span><small>BANCADA VAZIA</small></div>}
                  <div className="scene-scale-label">GRADE DE ENCAIXE <span>3D / ORBIT</span></div>
                </div>
                <div className="piece-library">
                  <div className="piece-library-head">
                    <strong>Peças de código</strong>
                    <span>{codePieces.filter((piece) => piece.group === activeGroup).length} disponíveis</span>
                  </div>
                  <div className="piece-groups" role="tablist" aria-label="Categorias de peças">
                    {pieceGroups.map((group) => (
                      <button type="button" role="tab" aria-selected={activeGroup === group} className={activeGroup === group ? 'active' : ''} key={group} onClick={() => setActiveGroup(group)}>{group}</button>
                    ))}
                  </div>
                  <div className="piece-list">
                    {codePieces.filter((piece) => piece.group === activeGroup).map((piece) => (
                      <button type="button" className="piece-button" key={piece.type} onClick={() => addPiece(piece)} style={{ '--piece-color': piece.color }}>
                        <span className="piece-studs" aria-hidden="true"><i /><i /><i /></span>
                        <span>{piece.label}</span>
                        <b aria-hidden="true">+</b>
                      </button>
                    ))}
                  </div>
                </div>
              </section>
            </>
          ) : (
            <section className="library-view" aria-label="Repertório de exercícios resolvidos">
              <div className="library-heading">
                <div><span className="eyebrow">ACERVO DO MÓDULO</span><h2>Exercícios resolvidos</h2></div>
                <label className="search-box"><span>Buscar</span><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Número ou código C" /></label>
              </div>
              {visibleSolutions.length ? (
                <div className="solution-list">
                  {visibleSolutions.map((solution) => (
                    <button type="button" key={solution.id} className={`solution-row${selectedSolution?.id === solution.id ? ' active' : ''}`} onClick={() => setSelectedSolutionId(solution.id)}>
                      <span className="solution-module">{String(solution.exercise).padStart(4, '0')}</span>
                      <span className="solution-file"><strong>Exercício {solution.exercise}</strong><small>{solution.filename} · imagem {solution.scan}</small></span>
                      <span className="solution-arrow">↗</span>
                    </button>
                  ))}
                </div>
              ) : (
                <div className="library-empty"><strong>Sem respostas catalogadas neste módulo.</strong><span>Os tópicos permanecem disponíveis na trilha.</span></div>
              )}
            </section>
          )}
        </main>

        <aside className="code-inspector">
          <div className="inspector-header">
            <div><span className="eyebrow">{activeView === 'library' ? `EXERCÍCIO ${selectedSolution?.exercise ?? '—'}` : 'SAÍDA DO MONTADOR'}</span><h2>{activeView === 'library' ? 'Solução em C' : 'Código C'}</h2></div>
            {activeView === 'build' && <span className={`code-status${generated.isValid ? ' valid' : ' invalid'}`}>{generated.isValid ? 'OK' : `${generated.diagnostics.length} AJUSTES`}</span>}
          </div>
          {activeView === 'build' && generated.diagnostics.length > 0 && (
            <div className="diagnostic-list" role="status">
              {generated.diagnostics.map((diagnostic, index) => <button type="button" key={`${diagnostic.blockId}-${index}`} onClick={() => setSelectedIndex(blocks.findIndex((block) => block.instanceId === diagnostic.blockId))}>{diagnostic.message}</button>)}
            </div>
          )}
          <div className="code-window">
            {activeView === 'build' ? (
              <pre>{generated.lines.map((line, index) => (
                <button type="button" key={`${line.blockId ?? 'program'}-${index}`} className={line.blockId && blocks[selectedIndex]?.instanceId === line.blockId ? 'code-line selected' : 'code-line'} disabled={!line.blockId} onClick={() => setSelectedIndex(blocks.findIndex((block) => block.instanceId === line.blockId))}><span>{String(index + 1).padStart(2, '0')}</span><code>{line.text || ' '}</code></button>
              ))}</pre>
            ) : (
              <pre className="solution-code"><code>{activeCode ?? 'Selecione uma resposta do acervo.'}</code></pre>
            )}
          </div>
          {activeView === 'build' ? (
            <div className="properties-panel">
              <div className="properties-heading"><span>PEÇA SELECIONADA</span>{selectedBlock && <button type="button" onClick={removeSelectedBlock}>Remover</button>}</div>
              <BlockEditor block={selectedBlock} onChange={updateSelectedBlock} layout={selectedBlock ? getBlockLayout(selectedBlock, selectedIndex) : null} />
            </div>
          ) : (
            <div className="solution-meta"><span>ARQUIVO DE ORIGEM</span><strong>{selectedSolution?.filename ?? '—'}</strong></div>
          )}
          <footer className="inspector-footer"><span>ALGORITMOS · C</span><span>{activeView === 'library' ? `${moduleSolutions.length} respostas` : 'C11'}</span></footer>
        </aside>
      </div>
    </div>
  )
}

export default App
