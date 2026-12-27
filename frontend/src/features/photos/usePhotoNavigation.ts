import { useLocation, useNavigate, useSearchParams } from 'react-router'

// Only a viewer opened by this list has a list entry immediately behind it.
export function usePhotoNavigation() {
  const { pathname, state } = useLocation()
  const navigate = useNavigate()
  const [search, setSearch] = useSearchParams()
  const photoId = search.get('photo')

  function open(id: string) {
    const next = new URLSearchParams(search)
    next.set('photo', id)
    setSearch(next, {
      replace: !!photoId,
      state: photoId ? state : { ...state, photoList: pathname },
    })
  }

  function close() {
    if (state?.photoList === pathname) {
      void navigate(-1)
      return
    }
    // Direct links and links from other workflows have no known list to pop.
    const next = new URLSearchParams(search)
    next.delete('photo')
    setSearch(next, { replace: true, state })
  }

  return { photoId, open, close }
}
