export function connectAmbulanceWebSocket(onMessage) {
  const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:'
  const wsUrl = `${protocol}//${window.location.host}/ws/ambulance/`
  const ws = new WebSocket(wsUrl)

  ws.onopen = () => {
    console.log('WebSocket connected')
  }

  ws.onmessage = (event) => {
    try {
      const data = JSON.parse(event.data)
      onMessage(data)
    } catch (e) {
      console.error('WS parse error', e)
    }
  }

  ws.onclose = () => {
    console.log('WebSocket disconnected')
  }

  ws.onerror = (err) => {
    console.error('WebSocket error', err)
  }

  return ws
}

export function connectPoliceWebSocket(onMessage) {
  const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:'
  const wsUrl = `${protocol}//${window.location.host}/ws/police/alerts/`
  const ws = new WebSocket(wsUrl)

  ws.onopen = () => {
    console.log('Police WebSocket connected')
  }

  ws.onmessage = (event) => {
    try {
      const data = JSON.parse(event.data)
      onMessage(data)
    } catch (e) {
      console.error('Police WS parse error', e)
    }
  }

  ws.onclose = () => {
    console.log('Police WebSocket disconnected')
  }

  ws.onerror = (err) => {
    console.error('Police WebSocket error', err)
  }

  return ws
}
