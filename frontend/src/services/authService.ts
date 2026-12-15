export interface LoginRequest {
  email: string
  password: string
}

export interface LoginResponse {
  token: string
  userId: number
}

export const authService = {
  login: async (credentials: LoginRequest): Promise<LoginResponse> => {
    const response = await fetch('/api/auth/login', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(credentials),
    })

    if (!response.ok) {
      // a proxy or a crashed backend can answer with an empty or non-JSON body
      const error = await response.json().catch(() => null)
      throw new Error(error?.detail || 'Login failed. Please try again.')
    }

    return response.json()
  }
}
