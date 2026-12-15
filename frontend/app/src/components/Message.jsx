
import React, { useEffect, useState } from 'react'
import { Alert } from 'react-bootstrap'

function Message({ variant, children, onClose }) {

  const [show, setShow] = useState(true)

  useEffect(() => {
    const timer = setTimeout(() => {
      setShow(false)
    }, 20000)

    return () => clearTimeout(timer)
  }, [])

  if (!show) {
    return null
  }

  return (
    <Alert
      variant={variant}
      dismissible
      onClose={() => {
        setShow(false);
        if (onClose) {
          onClose();
        }
      }}
    >
      {children}
    </Alert>
  )
}

export default Message
