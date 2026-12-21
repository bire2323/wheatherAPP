export function getWeatherTheme(weather, mode = 'light') {
  const icon = weather?.icon ?? ''
  const condition = weather?.condition?.toLowerCase() ?? ''
  const isNight = icon.endsWith('n')
  const dark = mode === 'dark'

  if (isNight) {
    return {
      label: 'night',
      background: 'linear-gradient(145deg, #101a36 0%, #1c355c 55%, #365d79 100%)',
      glow: 'rgba(166, 196, 232, 0.22)',
      hero: 'linear-gradient(135deg, rgba(28, 47, 89, 0.98), rgba(62, 99, 128, 0.94))',
    }
  }
  if (condition.includes('thunder')) {
    return {
      label: 'thunderstorm',
      background: dark
        ? 'linear-gradient(145deg, #101725 0%, #202c41 58%, #303b50 100%)'
        : 'linear-gradient(145deg, #262f43 0%, #4a596d 58%, #718096 100%)',
      glow: 'rgba(216, 225, 239, 0.16)',
      hero: dark
        ? 'linear-gradient(135deg, rgba(32, 42, 59, 0.98), rgba(67, 81, 103, 0.96))'
        : 'linear-gradient(135deg, rgba(49, 58, 76, 0.98), rgba(95, 111, 132, 0.94))',
    }
  }
  if (condition.includes('snow')) {
    return {
      label: 'snow',
      background: dark
        ? 'linear-gradient(145deg, #142435 0%, #20384d 54%, #31566b 100%)'
        : 'linear-gradient(145deg, #dceaf1 0%, #edf7fa 54%, #b7d1df 100%)',
      glow: 'rgba(255, 255, 255, 0.56)',
      hero: dark
        ? 'linear-gradient(135deg, rgba(53, 91, 116, 0.98), rgba(79, 123, 146, 0.96))'
        : 'linear-gradient(135deg, rgba(115, 165, 190, 0.96), rgba(173, 207, 220, 0.94))',
    }
  }
  if (condition.includes('rain') || condition.includes('drizzle')) {
    return {
      label: 'rain',
      background: dark
        ? 'linear-gradient(145deg, #101f32 0%, #1d3852 52%, #2b5069 100%)'
        : 'linear-gradient(145deg, #68869e 0%, #91aabd 52%, #bacbd4 100%)',
      glow: 'rgba(214, 232, 241, 0.22)',
      hero: dark
        ? 'linear-gradient(135deg, rgba(35, 75, 110, 0.98), rgba(56, 103, 132, 0.96))'
        : 'linear-gradient(135deg, rgba(65, 106, 139, 0.98), rgba(112, 149, 171, 0.94))',
    }
  }
  if (condition.includes('cloud')) {
    return {
      label: 'cloudy',
      background: dark
        ? 'linear-gradient(145deg, #182536 0%, #2a3c50 55%, #3b5062 100%)'
        : 'linear-gradient(145deg, #9fb2c3 0%, #bdccd7 55%, #dce5eb 100%)',
      glow: 'rgba(255, 255, 255, 0.42)',
      hero: dark
        ? 'linear-gradient(135deg, rgba(50, 81, 107, 0.98), rgba(80, 110, 132, 0.96))'
        : 'linear-gradient(135deg, rgba(100, 139, 171, 0.98), rgba(155, 180, 199, 0.94))',
    }
  }
  if (condition.includes('fog') || condition.includes('mist') || condition.includes('haze')) {
    return {
      label: 'fog',
      background: dark
        ? 'linear-gradient(145deg, #1a2531 0%, #303c49 55%, #46525b 100%)'
        : 'linear-gradient(145deg, #a5b4bc 0%, #cbd4d6 55%, #e6e9e5 100%)',
      glow: 'rgba(255, 255, 255, 0.3)',
      hero: dark
        ? 'linear-gradient(135deg, rgba(62, 79, 91, 0.98), rgba(96, 112, 121, 0.96))'
        : 'linear-gradient(135deg, rgba(104, 139, 158, 0.98), rgba(162, 181, 190, 0.95))',
    }
  }
  return {
    label: 'clear',
    background: dark
      ? 'linear-gradient(145deg, #14243d 0%, #244267 54%, #3b5f76 100%)'
      : 'linear-gradient(145deg, #74abe1 0%, #acd3ef 54%, #edf3e8 100%)',
    glow: 'rgba(255, 221, 146, 0.42)',
    hero: dark
      ? 'linear-gradient(135deg, rgba(38, 83, 133, 0.98), rgba(66, 122, 159, 0.96))'
      : 'linear-gradient(135deg, rgba(70, 137, 193, 0.98), rgba(126, 184, 218, 0.94))',
  }
}
