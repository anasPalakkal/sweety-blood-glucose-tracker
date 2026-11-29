import axios from 'axios'

const GENERIC_MESSAGE = 'Something went wrong. Please try again.'

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL,
  withCredentials: true,
})

// Normalizes any failed request into a message plus per-field messages for the forms.
export function getApiError(error) {
  if (error.response) {
    const apiError = error.response.data?.error
    return { message: apiError?.message ?? GENERIC_MESSAGE, fields: apiError?.fields ?? {} }
  }

  if (error.request) {
    return { message: 'Unable to reach the server. Please try again.', fields: {} }
  }

  return { message: GENERIC_MESSAGE, fields: {} }
}

// Field-level messages when the server sent them, otherwise one message for the whole form.
export function getFormErrors(error) {
  const { message, fields } = getApiError(error)
  return Object.keys(fields).length > 0 ? fields : { form: message }
}