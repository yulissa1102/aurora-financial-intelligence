import { simulate } from './model'
self.onmessage = (e) => {
  const { weights, shocks, count } = e.data
  self.postMessage(simulate(weights, shocks, count))
}
