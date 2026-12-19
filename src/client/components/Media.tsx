import classnames from 'classnames'
import React from 'react'
import { MdError, MdExpandMore, MdMic, MdMicOff, MdPerson, MdTune, MdVideocam, MdVideocamOff } from 'react-icons/md'
import { connect } from 'react-redux'
import { dial } from '../actions/CallActions'
import { enumerateDevices, getDeviceId, getMediaStream, MediaDevice, MediaKind, play, setDeviceIdOrDisable, toggleDevice } from '../actions/MediaActions'
import { error, info, warning } from '../actions/NotifyActions'
import { StreamTypeCamera } from '../actions/StreamActions'
import { DEVICE_DEFAULT_ID, DEVICE_DISABLED_ID, DialState, DIAL_STATE_HUNG_UP, ME } from '../constants'
import { MediaState } from '../reducers/media'
import { LocalStream } from '../reducers/streams'
import { State } from '../store'
import { config, MediaStream } from '../window'
import { Alert, Alerts } from './Alerts'
import DeviceTest from './DeviceTest'
import { Message } from './Message'
import { Unsupported } from './Unsupported'
import VideoSrc from './VideoSrc'
import VUMeter from './VUMeter'

const { network, callId } = config

export type MediaProps = MediaState & {
  joinEnabled: boolean
  dial: typeof dial
  dialState: DialState
  visible: boolean
  enumerateDevices: typeof enumerateDevices
  setDeviceId: typeof setDeviceIdOrDisable
  toggleDevice: typeof toggleDevice
  stream?: LocalStream
  getMediaStream: typeof getMediaStream
  play: typeof play
  logInfo: typeof info
  logWarning: typeof warning
  logError: typeof error
  nickname?: string
}

export interface MediaComponentState {
  nickname: string
  error?: boolean
  testVisible: boolean
}

function mapStateToProps(state: State) {
  const stream = state.streams.localStreams[StreamTypeCamera]

  return {
    ...state.media,
    nickname: state.nicknames[ME],
    stream: stream,
    joinEnabled:
      state.media.dialState === DIAL_STATE_HUNG_UP &&
      state.media.socketConnected &&
      !state.media.loading,
    visible: state.media.dialState === DIAL_STATE_HUNG_UP,
  }
}

const mapDispatchToProps = {
  enumerateDevices,
  dial,
  toggleDevice,
  setDeviceId: setDeviceIdOrDisable,
  getMediaStream,
  play,
  logInfo: info,
  logWarning: warning,
  logError: error,
}

const c = connect(mapStateToProps, mapDispatchToProps)

export class MediaForm
extends React.PureComponent<MediaProps, MediaComponentState> {
  constructor(props: MediaProps) {
    super(props)
    this.state = {
      nickname: props.nickname || '',
      testVisible: false,
    }
  }

  toggleDeviceTest = () => {
    this.setState({ testVisible: !this.state.testVisible })
  }

  async componentDidMount() {
    let stream: MediaStream

    try {
      const res = await this.getMediaStream()
      stream = res.stream
    } catch(e) {
      stream = new MediaStream()
    }

    await this.props.enumerateDevices({
      getUserMedia: stream.getTracks().length === 0,
    })
  }
  async componentDidUpdate(prevProps: MediaProps) {
    const { video, audio } = this.props

    const prevVideo = prevProps.video
    const prevAudio = prevProps.audio

    if (video === prevVideo && audio === prevAudio) {
      return
    }

    const { stream } = this.props

    if (stream) {
      stream.stream.getTracks().forEach(t => t.stop())
    }

    try {
      await this.getMediaStream()
    } catch {
      this.setState({error: true})
    }
  }
  getMediaStream = async () => {
    const constraints: MediaStreamConstraints = {
      audio: false,
      video: false,
    }

    const { audio, video } = this.props

    if (audio.enabled) {
      constraints.audio = audio.constraints
    }

    if (video.enabled) {
      constraints.video = video.constraints
    }

    return this.props.getMediaStream(constraints)
  }
  handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    const { nickname } = this.state
    localStorage && (localStorage.nickname = nickname)
    event.preventDefault()
    const { props } = this

    props.logInfo('Dialling...')
    try {
      await props.dial({
        nickname,
      })
    } catch (err) {
      props.logError('Error dialling: {0}', err)
    }
  }
  handleVideoChange = async (event: React.ChangeEvent<HTMLSelectElement>) => {
    this.handleChange('video', event.target.value)
  }
  handleAudioChange = async (event: React.ChangeEvent<HTMLSelectElement>) => {
    this.handleChange('audio', event.target.value)
  }
  handleNicknameChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    this.setState({ nickname: event.target.value })
  }
  handleChange = (kind: MediaKind, deviceId: string) => {
    this.props.setDeviceId({
      kind,
      deviceId,
    })
  }
  handleToggleAudio = () => {
    this.props.toggleDevice({
      kind: 'audio',
      enabled: !this.props.audio.enabled,
    })
  }
  handleToggleVideo = () => {
    this.props.toggleDevice({
      kind: 'video',
      enabled: !this.props.video.enabled,
    })
  }
  render() {
    const { props } = this
    const { audio, video, stream } = props
    const { nickname } = this.state

    const videoId = getDeviceId(video.enabled, video.constraints)
    const audioId = getDeviceId(audio.enabled, audio.constraints)

    return (
      <form className='media' onSubmit={this.handleSubmit}>
        <div className='media-header'>
          <h1 className='media-title'>Join Call</h1>
          <span className='media-room'>{callId}</span>
        </div>

        <div className='media-preview'>
          <VideoSrc
            srcObject={stream ? stream.stream : null}
            autoPlay
            muted
            mirrored={stream && stream.mirror}
          />
          {!video.enabled && (
            <div className='media-preview-off'>
              <MdVideocamOff />
              <span>Camera is off</span>
            </div>
          )}
          <div className='media-preview-bar'>
            <button
              type='button'
              className={classnames('media-toggle', { off: !audio.enabled })}
              onClick={this.handleToggleAudio}
              title={audio.enabled ? 'Mute microphone' : 'Unmute microphone'}
            >
              {audio.enabled ? <MdMic /> : <MdMicOff />}
            </button>
            <button
              type='button'
              className={classnames('media-toggle', { off: !video.enabled })}
              onClick={this.handleToggleVideo}
              title={video.enabled ? 'Turn camera off' : 'Turn camera on'}
            >
              {video.enabled ? <MdVideocam /> : <MdVideocamOff />}
            </button>
            {stream && <VUMeter streamId={stream.streamId} />}
          </div>
        </div>

        <div className='media-field'>
          <label className='media-label' htmlFor='video-input'>
            <MdVideocam className='media-label-icon' />
            Camera
          </label>
          <div className='media-select-wrapper'>
            <select
              id='video-input'
              name='video-input'
              onChange={this.handleVideoChange}
              value={videoId}
              autoComplete='off'
            >
              <Options
                devices={props.devices.video}
                default={DEVICE_DEFAULT_ID}
                type='videoinput'
              />
            </select>
          </div>
        </div>

        <div className='media-field'>
          <label className='media-label' htmlFor='audio-input'>
            <MdMic className='media-label-icon' />
            Microphone
          </label>
          <div className='media-select-wrapper'>
            <select
              id='audio-input'
              name='audio-input'
              onChange={this.handleAudioChange}
              value={audioId}
              autoComplete='off'
            >
              <Options
                devices={props.devices.audio}
                default={DEVICE_DEFAULT_ID}
                type='audioinput'
              />
            </select>
          </div>
        </div>

        <div className='media-field'>
          <label className='media-label' htmlFor='nickname'>
            <MdPerson className='media-label-icon' />
            Your name
          </label>
          <input
            required
            id='nickname'
            name='nickname'
            type='text'
            placeholder='Enter your name'
            autoFocus
            onChange={this.handleNicknameChange}
            value={nickname}
          />
        </div>

        <div className='media-test'>
          <button
            type='button'
            className='media-test-toggle'
            onClick={this.toggleDeviceTest}
            aria-expanded={this.state.testVisible}
          >
            <MdTune className='media-label-icon' />
            <span>
              {this.state.testVisible
                ? 'Hide device check'
                : 'Device check'}
            </span>
            <MdExpandMore
              className={classnames('media-test-chevron', {
                open: this.state.testVisible,
              })}
            />
          </button>
          {this.state.testVisible && (
            <DeviceTest
              stream={stream}
              logError={this.props.logError}
              logInfo={this.props.logInfo}
            />
          )}
        </div>

        {this.state.error && (
          <Message className='message-error'>
            <MdError className='icon' />
            <span>
              Could not get access to microphone or camera. Please grant the
              necessary permissions and try again.
            </span>
          </Message>
        )}

        <Unsupported />

        <button
          type='submit'
          className='media-join'
          disabled={!props.joinEnabled}
        >
          Join Call
        </button>

        <div className='media-footer'>
          <span className='network-info'>{network} network</span>
          <a className='button-abort' href={config.baseUrl || '/'}>Cancel</a>
        </div>
      </form>
    )
  }
}

export interface AutoplayProps {
  play: () => void
}

export const AutoplayMessage = React.memo(
  function Autoplay(props: AutoplayProps) {
    return (
      <React.Fragment>
        Your browser has blocked video autoplay on this page.
        To continue with your call, please press the play button:
        &nbsp;
        <button className='button' onClick={props.play}>
          Play
        </button>
      </React.Fragment>
    )
  },
)

export const Media = c(React.memo(function Media(props: MediaProps) {
  return (
    <div className='media-container'>
      <Alerts>
        {props.autoplayError && (
          <Alert>
            <AutoplayMessage play={props.play} />
          </Alert>
        )}
      </Alerts>

      {props.visible && <MediaForm {...props} />}
    </div>
  )
}))

interface OptionsProps {
  devices: MediaDevice[]
  type: 'audioinput' | 'videoinput'
  default: string
}

const labels = {
  audioinput: 'Audio',
  videoinput: 'Video',
}

function Options(props: OptionsProps) {
  const label = labels[props.type]
  return (
    <React.Fragment>
      <option value={DEVICE_DISABLED_ID}>No {label}</option>
      <option value={DEVICE_DEFAULT_ID}>Default {label}</option>
      {
        props.devices
        .map(device =>
          <option
            key={device.id}
            value={device.id}
          >
            {device.name || device.type}
          </option>,
        )
      }
    </React.Fragment>
  )
}
