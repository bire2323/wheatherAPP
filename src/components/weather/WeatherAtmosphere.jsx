export default function WeatherAtmosphere({ type }) {
  return (
    <div aria-hidden="true" className={`weather-atmosphere weather-atmosphere--${type}`}>
      {type === 'clear' && <span className="atmosphere-sun" />}
      {type === 'cloudy' && (
        <span className="atmosphere-clouds">
          <i /><i /><i />
        </span>
      )}
      {type === 'fog' && <span className="atmosphere-fog" />}
      {type === 'rain' && <span className="atmosphere-rain" />}
      {type === 'thunderstorm' && <span className="atmosphere-lightning" />}
      {type === 'snow' && <span className="atmosphere-snow"><i /><i /><i /><i /><i /></span>}
      {type === 'night' && <span className="atmosphere-moon" />}
    </div>
  )
}
